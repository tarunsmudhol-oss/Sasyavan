import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateSvCode } from '@/lib/sv-code'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const body = await req.json()
  const { full_name, phone, state, district, village, land_size_acres, farming_mode, main_crops } = body

  if (!full_name || !phone || !state || !district || !village) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  let sv_code = ''
  for (let i = 0; i < 10; i++) {
    const candidate = generateSvCode()
    const { data } = await supabase.from('farmers').select('id').eq('sv_code', candidate).maybeSingle()
    if (!data) {
      sv_code = candidate
      break
    }
  }
  if (!sv_code) {
    return NextResponse.json({ error: 'Could not allocate SV-code' }, { status: 500 })
  }

  const { error } = await supabase.from('farmers').insert({
    auth_user_id: user.id,
    sv_code,
    full_name,
    phone,
    email: user.email || null,
    state,
    district,
    village,
    land_size_acres,
    farming_mode,
    main_crops,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ sv_code })
}