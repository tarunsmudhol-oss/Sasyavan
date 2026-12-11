import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  // Verify caller is admin
  const { data: me } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle()
  if (!me || me.role !== 'admin' || me.status !== 'active') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { request_id } = await req.json()
  if (!request_id) {
    return NextResponse.json({ error: 'request_id required' }, { status: 400 })
  }

  // Load request
  const { data: reqRow, error: loadErr } = await supabase
    .from('approval_requests')
    .select('*')
    .eq('id', request_id)
    .maybeSingle()
  if (loadErr || !reqRow) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 })
  }
  if (!['pending', 'escalated'].includes(reqRow.status)) {
    return NextResponse.json({ error: `Already ${reqRow.status}` }, { status: 400 })
  }

  const now = new Date().toISOString()

  // Update target profile status to active
  const { error: profErr } = await supabase
    .from('profiles')
    .update({ status: 'active', approved_by: user.id, approved_at: now, reject_reason: null })
    .eq('id', reqRow.target_profile_id)
  if (profErr) return NextResponse.json({ error: profErr.message }, { status: 500 })

  // Update request
  const { error: reqErr } = await supabase
    .from('approval_requests')
    .update({ status: 'approved', decided_by: user.id, decided_at: now })
    .eq('id', request_id)
  if (reqErr) return NextResponse.json({ error: reqErr.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
