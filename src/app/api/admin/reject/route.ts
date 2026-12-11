import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { data: me } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .maybeSingle()
  if (!me || me.role !== 'admin' || me.status !== 'active') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { request_id, reason } = await req.json()
  if (!request_id || !reason) {
    return NextResponse.json({ error: 'request_id and reason required' }, { status: 400 })
  }

  const { data: reqRow } = await supabase
    .from('approval_requests')
    .select('*')
    .eq('id', request_id)
    .maybeSingle()
  if (!reqRow) return NextResponse.json({ error: 'Request not found' }, { status: 404 })
  if (!['pending', 'escalated'].includes(reqRow.status)) {
    return NextResponse.json({ error: `Already ${reqRow.status}` }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { error: profErr } = await supabase
    .from('profiles')
    .update({ status: 'rejected', reject_reason: reason, approved_by: null, approved_at: null })
    .eq('id', reqRow.target_profile_id)
  if (profErr) return NextResponse.json({ error: profErr.message }, { status: 500 })

  const { error: reqErr } = await supabase
    .from('approval_requests')
    .update({ status: 'rejected', decided_by: user.id, decided_at: now, admin_notes: reason })
    .eq('id', request_id)
  if (reqErr) return NextResponse.json({ error: reqErr.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
