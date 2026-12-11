'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

type Props = {
  request: {
    id: string
    request_type: 'mentor_application' | 'farmer_registration' | 'worker_registration'
    status: 'pending' | 'approved' | 'rejected' | 'escalated'
    created_at: string
    target: {
      id: string
      full_name: string
      phone: string
      role: string
      sv_code: string | null
      state: string | null
      district: string | null
      village: string | null
    } | null
  }
}

function fmtDate(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`
}

export default function ApprovalRow({ request }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  const escalated = request.status === 'escalated'
  const ageHours = Math.floor((Date.now() - new Date(request.created_at).getTime()) / 36e5)

  const kindLabel = {
    mentor_application: 'Mentor',
    farmer_registration: 'Farmer',
    worker_registration: 'Shramik',
  }[request.request_type]

  async function approve() {
    setLoading(true)
    const res = await fetch('/api/admin/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: request.id }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Approve failed')
    toast.success(`${request.target?.full_name ?? 'Account'} approved`)
    router.refresh()
  }

  async function reject() {
    if (!reason.trim()) return toast.error('Give a reason')
    setLoading(true)
    const res = await fetch('/api/admin/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: request.id, reason }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Reject failed')
    toast.success('Rejected')
    router.refresh()
  }

  if (!request.target) return null

  return (
    <div className={`panel p-6 ${escalated ? 'border-[color:var(--color-danger)]' : ''}`}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="chip chip-active">{kindLabel}</span>
            {escalated && (
              <span className="rounded-full bg-[color:var(--color-danger)] text-white px-3 py-1 text-[10px] uppercase tracking-widest font-bold">
                Escalated · {ageHours}h
              </span>
            )}
            <span className="font-display text-xs text-[color:var(--color-ink-soft)]">{request.target.sv_code}</span>
          </div>
          <h3 className="mt-3 font-display text-xl font-bold">{request.target.full_name}</h3>
          <p className="text-sm text-[color:var(--color-ink-soft)]">
            {request.target.phone} · {request.target.village}, {request.target.district}, {request.target.state}
          </p>
          <p className="mt-1 text-xs text-[color:var(--color-ink-muted)]" suppressHydrationWarning>
            Submitted {fmtDate(request.created_at)}
          </p>
        </div>

        {!rejecting && (
          <div className="flex gap-3 shrink-0">
            <button onClick={approve} disabled={loading} className="btn-3d" style={{ padding: '12px 22px', fontSize: 14 }}>
              Approve
            </button>
            <button
              onClick={() => setRejecting(true)}
              disabled={loading}
              className="btn-3d-danger"
              style={{ padding: '12px 22px', fontSize: 14 }}
            >
              Reject
            </button>
          </div>
        )}
      </div>

      {rejecting && (
        <div className="mt-5 border-t rule pt-5 space-y-3">
          <label className="eyebrow">Rejection reason (shown to applicant)</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="field"
            placeholder="e.g. Qualification unclear — please upload a copy of your degree."
          />
          <div className="flex gap-3">
            <button onClick={reject} disabled={loading} className="btn-3d-danger" style={{ padding: '12px 22px', fontSize: 14 }}>
              Confirm reject
            </button>
            <button onClick={() => { setRejecting(false); setReason('') }} className="btn-3d-ghost" style={{ padding: '12px 22px', fontSize: 14 }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
