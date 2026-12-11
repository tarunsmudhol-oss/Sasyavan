import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { generateSvCode } from '@/lib/sv-code'

export async function POST(req: Request) {
  // Guard: env vars loaded?
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({
      error: 'Server config error: SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local and restart `npm run dev`.',
    }, { status: 500 })
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({
      error: 'Server config error: NEXT_PUBLIC_SUPABASE_URL is not set.',
    }, { status: 500 })
  }

  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({
      error: 'Not authenticated. Log in with your Mentor phone number first — your session cookie is missing or expired.',
    }, { status: 401 })
  }

  // Verify caller is active mentor
  const { data: me } = await supabase
    .from('profiles')
    .select('id, role, status')
    .eq('id', user.id)
    .maybeSingle()
  if (!me) {
    return NextResponse.json({ error: 'No profile found for this account' }, { status: 403 })
  }
  if (me.role !== 'mentor') {
    return NextResponse.json({
      error: `Only Mentors can add farmers. You are logged in as ${me.role}. Log out and log in with your Mentor phone number (incognito window works).`,
    }, { status: 403 })
  }
  if (me.status !== 'active') {
    return NextResponse.json({
      error: `Your Mentor account status is "${me.status}". Admin must set it to active before you can add farmers.`,
    }, { status: 403 })
  }

  const body = await req.json()
  const {
    full_name, phone, age, gender,
    state, district, village, address_line,
    land_size_acres, farming_mode, main_crops,
    govt_doc_type, govt_doc_last4,
    photo_url, field_photo_url, govt_doc_url,
  } = body

  if (!full_name || !phone || !state || !district || !village) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Service-role client bypasses RLS + signup gates
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  // 1. Create (or find) auth user for this phone
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    phone: phone.replace('+', ''),
    phone_confirm: true,
  })

  let authUserId: string | null = created?.user?.id ?? null

  if (createErr) {
    if (createErr.message.toLowerCase().includes('already')) {
      const { data: list } = await admin.auth.admin.listUsers()
      const existing = list?.users.find(u => u.phone === phone.replace('+', ''))
      if (!existing) {
        return NextResponse.json({ error: '[auth.listUsers] Phone exists but user not found — service role key may be invalid' }, { status: 500 })
      }
      authUserId = existing.id

      const { data: existingProfile } = await admin
        .from('profiles').select('id').eq('id', authUserId).maybeSingle()
      if (existingProfile) {
        return NextResponse.json({ error: 'This phone is already registered' }, { status: 409 })
      }
    } else {
      return NextResponse.json({ error: `[auth.createUser] ${createErr.message}` }, { status: 500 })
    }
  }

  if (!authUserId) {
    return NextResponse.json({ error: '[auth.createUser] Failed to create auth user — service role key may be invalid' }, { status: 500 })
  }

  // 2. Allocate unique SV-code
  let sv_code = ''
  for (let i = 0; i < 10; i++) {
    const candidate = generateSvCode()
    const { data: hit } = await admin.from('profiles').select('id').eq('sv_code', candidate).maybeSingle()
    if (!hit) { sv_code = candidate; break }
  }
  if (!sv_code) return NextResponse.json({ error: 'Could not allocate SV-code' }, { status: 500 })

  // 3. Insert profile (pending)
  const { error: profErr } = await admin.from('profiles').insert({
    id: authUserId,
    role: 'farmer',
    status: 'pending',
    sv_code,
    full_name,
    phone,
    state,
    district,
    village,
    created_by: user.id,
  })
  if (profErr) {
    // Rollback: delete orphan auth user so retry works
    await admin.auth.admin.deleteUser(authUserId).catch(() => {})
    const hint = profErr.message.toLowerCase().includes('row-level')
      ? ' — this almost always means SUPABASE_SERVICE_ROLE_KEY is wrong or missing. Verify in .env.local and restart dev server.'
      : ''
    return NextResponse.json({ error: `[profiles] ${profErr.message}${hint}` }, { status: 500 })
  }

  // 4. Insert farmer_details
  const { error: detErr } = await admin.from('farmer_details').insert({
    profile_id: authUserId,
    mentor_id: user.id,
    land_size_acres,
    farming_mode,
    main_crops: main_crops ?? [],
    age: age ?? null,
    gender: gender ?? null,
    address_line: address_line ?? null,
    govt_doc_type: govt_doc_type ?? null,
    govt_doc_last4: govt_doc_last4 ?? null,
    photo_url: photo_url ?? null,
    field_photo_url: field_photo_url ?? null,
    govt_doc_url: govt_doc_url ?? null,
  })
  if (detErr) {
    // Rollback: remove the profile + auth user we just created
    await admin.from('profiles').delete().eq('id', authUserId)
    await admin.auth.admin.deleteUser(authUserId).catch(() => {})
    return NextResponse.json({ error: `[farmer_details] ${detErr.message}` }, { status: 500 })
  }

  // 5. Create approval request
  const { error: reqErr } = await admin.from('approval_requests').insert({
    target_profile_id: authUserId,
    requested_by: user.id,
    request_type: 'farmer_registration',
    status: 'pending',
  })
  if (reqErr) {
    // Rollback
    await admin.from('farmer_details').delete().eq('profile_id', authUserId)
    await admin.from('profiles').delete().eq('id', authUserId)
    await admin.auth.admin.deleteUser(authUserId).catch(() => {})
    return NextResponse.json({ error: `[approval_requests] ${reqErr.message}` }, { status: 500 })
  }

  return NextResponse.json({ sv_code, status: 'pending' })
}
