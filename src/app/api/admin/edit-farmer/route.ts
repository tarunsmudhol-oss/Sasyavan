import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Server config error: SUPABASE_SERVICE_ROLE_KEY not set.' }, { status: 500 })
  }

  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { data: me } = await supabase.from('profiles').select('role, status').eq('id', user.id).maybeSingle()
  if (!me || me.role !== 'admin') return NextResponse.json({ error: 'Admin only' }, { status: 403 })

  const body = await req.json()
  const {
    farmer_id, full_name, phone, status,
    village, district, state, address_line,
    age, gender, land_size_acres, farming_mode, main_crops,
    govt_doc_type, govt_doc_last4,
  } = body

  if (!farmer_id) return NextResponse.json({ error: 'farmer_id required' }, { status: 400 })

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  // Update profiles
  const { error: pErr } = await admin.from('profiles').update({
    full_name, phone, status, village, district, state,
  }).eq('id', farmer_id).eq('role', 'farmer')
  if (pErr) return NextResponse.json({ error: `[profiles] ${pErr.message}` }, { status: 500 })

  // Update farmer_details (upsert — row may be missing if created before v3)
  const { error: dErr } = await admin.from('farmer_details').upsert({
    profile_id: farmer_id,
    age, gender, address_line,
    land_size_acres, farming_mode,
    main_crops: main_crops ?? [],
    govt_doc_type, govt_doc_last4,
  }, { onConflict: 'profile_id' })
  if (dErr) return NextResponse.json({ error: `[farmer_details] ${dErr.message}` }, { status: 500 })

  // If phone changed, sync auth user phone so login still works
  if (phone) {
    const phoneClean = phone.replace('+', '')
    const { error: aErr } = await admin.auth.admin.updateUserById(farmer_id, { phone: phoneClean })
    if (aErr && !aErr.message.toLowerCase().includes('same')) {
      return NextResponse.json({ error: `[auth.updateUser] ${aErr.message}` }, { status: 500 })
    }
  }

  return NextResponse.json({ ok: true })
}
