import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateSvCode } from '@/lib/sv-code'
import { createHash } from 'crypto'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const body = await req.json()
  const {
    full_name, phone, state, district, village, panchayat,
    qualification, experience_years, expertise, aadhaar, bio,
  } = body

  if (!full_name || !phone || !state || !district || !village || !panchayat) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Generate unique SV-code with M prefix for Mentor (MV-XXXXX)
  let sv_code = ''
  for (let i = 0; i < 10; i++) {
    const candidate = 'MV-' + generateSvCode().slice(3)
    const { data } = await supabase.from('profiles').select('id').eq('sv_code', candidate).maybeSingle()
    if (!data) { sv_code = candidate; break }
  }
  if (!sv_code) {
    return NextResponse.json({ error: 'Could not allocate code' }, { status: 500 })
  }

  // Insert profile (status: pending)
  const { error: profileErr } = await supabase.from('profiles').insert({
    id: user.id,
    role: 'mentor',
    status: 'pending',
    sv_code,
    full_name,
    phone,
    state,
    district,
    village,
  })
  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 500 })
  }

  // Aadhaar hash (never store plaintext)
  const aadhaarHash = aadhaar ? createHash('sha256').update(aadhaar).digest('hex') : null
  const aadhaarLast4 = aadhaar ? aadhaar.slice(-4) : null

  // Insert mentor_details
  const { error: detailsErr } = await supabase.from('mentor_details').insert({
    profile_id: user.id,
    qualification,
    expertise: expertise ?? [],
    experience_years: experience_years ?? 0,
    panchayat,
    aadhaar_last4: aadhaarLast4,
    aadhaar_hash: aadhaarHash,
    bio,
  })
  if (detailsErr) {
    return NextResponse.json({ error: detailsErr.message }, { status: 500 })
  }

  // Create approval request
  const { error: reqErr } = await supabase.from('approval_requests').insert({
    target_profile_id: user.id,
    requested_by: user.id,
    request_type: 'mentor_application',
    status: 'pending',
  })
  if (reqErr) {
    return NextResponse.json({ error: reqErr.message }, { status: 500 })
  }

  return NextResponse.json({ sv_code, status: 'pending' })
}
