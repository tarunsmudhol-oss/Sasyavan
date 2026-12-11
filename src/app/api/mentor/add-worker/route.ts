import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { generateSvCode } from '@/lib/sv-code'
import { createHash } from 'crypto'

export async function POST(req: Request) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { data: me } = await supabase
    .from('profiles')
    .select('id, role, status')
    .eq('id', user.id)
    .maybeSingle()
  if (!me || me.role !== 'mentor' || me.status !== 'active') {
    return NextResponse.json({ error: 'Only active Mentors can add shramiks' }, { status: 403 })
  }

  const body = await req.json()
  const {
    full_name, phone, state, district, village,
    skills, experience_years, is_mukadam, crew_size, aadhaar,
  } = body

  if (!full_name || !phone || !state || !district || !village) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  if (!Array.isArray(skills) || skills.length === 0) {
    return NextResponse.json({ error: 'Pick at least one skill' }, { status: 400 })
  }

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  // 1. Create auth user
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    phone: phone.replace('+', ''),
    phone_confirm: true,
  })

  let authUserId: string | null = created?.user?.id ?? null

  if (createErr) {
    if (createErr.message.toLowerCase().includes('already')) {
      const { data: list } = await admin.auth.admin.listUsers()
      const existing = list?.users.find(u => u.phone === phone.replace('+', ''))
      if (!existing) return NextResponse.json({ error: 'Phone exists but user not found' }, { status: 500 })
      authUserId = existing.id

      const { data: existingProfile } = await admin
        .from('profiles').select('id').eq('id', authUserId).maybeSingle()
      if (existingProfile) {
        return NextResponse.json({ error: 'This phone is already registered' }, { status: 409 })
      }
    } else {
      return NextResponse.json({ error: createErr.message }, { status: 500 })
    }
  }

  if (!authUserId) return NextResponse.json({ error: 'Failed to create auth user' }, { status: 500 })

  // 2. SV-code (WK- prefix for worker)
  let sv_code = ''
  for (let i = 0; i < 10; i++) {
    const candidate = 'WK-' + generateSvCode().slice(3)
    const { data: hit } = await admin.from('profiles').select('id').eq('sv_code', candidate).maybeSingle()
    if (!hit) { sv_code = candidate; break }
  }
  if (!sv_code) return NextResponse.json({ error: 'Could not allocate code' }, { status: 500 })

  // 3. Profile
  const { error: profErr } = await admin.from('profiles').insert({
    id: authUserId,
    role: 'worker',
    status: 'pending',
    sv_code,
    full_name,
    phone,
    state,
    district,
    village,
    created_by: user.id,
  })
  if (profErr) return NextResponse.json({ error: profErr.message }, { status: 500 })

  // 4. worker_details
  const aadhaarHash = aadhaar ? createHash('sha256').update(aadhaar).digest('hex') : null
  const aadhaarLast4 = aadhaar ? aadhaar.slice(-4) : null

  const { error: detErr } = await admin.from('worker_details').insert({
    profile_id: authUserId,
    mentor_id: user.id,
    skills: skills ?? [],
    experience_years: experience_years ?? 0,
    is_mukadam: !!is_mukadam,
    crew_size: crew_size ?? 0,
    aadhaar_hash: aadhaarHash,
    aadhaar_last4: aadhaarLast4,
  })
  if (detErr) return NextResponse.json({ error: detErr.message }, { status: 500 })

  // 5. Approval request
  const { error: reqErr } = await admin.from('approval_requests').insert({
    target_profile_id: authUserId,
    requested_by: user.id,
    request_type: 'worker_registration',
    status: 'pending',
  })
  if (reqErr) return NextResponse.json({ error: reqErr.message }, { status: 500 })

  return NextResponse.json({ sv_code, status: 'pending' })
}
