'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'

type Target = {
  id: string; full_name: string; phone: string; role: string
  sv_code: string | null; state: string | null; district: string | null; village: string | null
  created_by: string | null
}
type FarmerDetails = {
  land_size_acres: number | null; farming_mode: string | null; main_crops: string[] | null
  age: number | null; gender: string | null; address_line: string | null
  govt_doc_type: string | null; govt_doc_last4: string | null
}
type WorkerDetails = {
  skills: string[] | null; experience_years: number | null
  is_mukadam: boolean | null; crew_size: number | null
}
type MentorLite = { id: string; full_name: string; phone: string; sv_code: string | null }

type Props = {
  request: {
    id: string
    request_type: 'mentor_application' | 'farmer_registration' | 'worker_registration'
    status: 'pending' | 'approved' | 'rejected' | 'escalated'
    created_at: string
  }
  target: Target
  farmerDetails: FarmerDetails | null
  workerDetails: WorkerDetails | null
  mentor: MentorLite | null
  photos: { farmer: string | null; field: string | null; govt: string | null; worker: string | null }
}

function fmtDate(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`
}

export default function ApprovalCard(p: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  const escalated = p.request.status === 'escalated'
  const ageHours = Math.floor((Date.now() - new Date(p.request.created_at).getTime()) / 36e5)
  const kindLabel = {
    mentor_application: 'Mentor',
    farmer_registration: 'Farmer',
    worker_registration: 'Shramik',
  }[p.request.request_type]

  async function approve() {
    setLoading(true)
    const res = await fetch('/api/admin/approve', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: p.request.id }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Approve failed')
    toast.success(`${p.target.full_name} approved`)
    router.refresh()
  }

  async function reject() {
    if (!reason.trim()) return toast.error('Give a reason')
    setLoading(true)
    const res = await fetch('/api/admin/reject', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: p.request.id, reason }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Reject failed')
    toast.success('Rejected')
    router.refresh()
  }

  const fd = p.farmerDetails
  const wd = p.workerDetails

  return (
    <div className={`panel p-5 sm:p-6 ${escalated ? 'border-[color:var(--color-danger)]' : ''}`}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="chip chip-active">{kindLabel}</span>
            {escalated && (
              <span className="rounded-full bg-[color:var(--color-danger)] text-white px-3 py-1 text-[10px] uppercase tracking-widest font-bold">
                Escalated · {ageHours}h
              </span>
            )}
            <span className="font-display text-xs text-[color:var(--color-ink-soft)]">{p.target.sv_code}</span>
          </div>
          <h3 className="mt-3 font-display text-xl sm:text-2xl font-bold">{p.target.full_name}</h3>
          <p className="text-sm text-[color:var(--color-ink-soft)]">
            {p.target.phone} · {p.target.village}, {p.target.district}, {p.target.state}
          </p>
          <p className="mt-1 text-xs text-[color:var(--color-ink-muted)]" suppressHydrationWarning>
            Submitted {fmtDate(p.request.created_at)}
          </p>
        </div>
        {!rejecting && (
          <div className="flex gap-2 shrink-0">
            <button onClick={approve} disabled={loading} className="btn-3d" style={{ padding: '10px 18px', fontSize: 13 }}>
              Approve
            </button>
            <button onClick={() => setRejecting(true)} disabled={loading} className="btn-3d-danger" style={{ padding: '10px 18px', fontSize: 13 }}>
              Reject
            </button>
          </div>
        )}
      </div>

      {/* Mentor badge */}
      {p.mentor && (
        <div className="mt-5 rounded-lg px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--color-bg-2)' }}>
          <div>
            <p className="eyebrow">Registered by Mentor</p>
            <p className="mt-0.5 text-sm font-medium">
              {p.mentor.full_name} <span className="text-[color:var(--color-ink-soft)]">· {p.mentor.sv_code} · {p.mentor.phone}</span>
            </p>
          </div>
          <Link href={`/admin/mentors/${p.mentor.id}`} className="text-xs text-[color:var(--color-leaf)] hover:underline whitespace-nowrap">View mentor →</Link>
        </div>
      )}

      {/* Farmer details */}
      {p.target.role === 'farmer' && fd && (
        <>
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Cell label="Age" value={fd.age?.toString() ?? '—'} />
            <Cell label="Gender" value={fd.gender ?? '—'} capitalize />
            <Cell label="Land" value={fd.land_size_acres ? `${fd.land_size_acres} acres` : '—'} />
            <Cell label="Farming mode" value={fd.farming_mode ?? '—'} capitalize />
          </div>
          {fd.address_line && (
            <div className="mt-4">
              <p className="eyebrow">Address</p>
              <p className="mt-1 text-sm">{fd.address_line}</p>
            </div>
          )}
          {(fd.main_crops ?? []).length > 0 && (
            <div className="mt-4">
              <p className="eyebrow mb-2">Main crops</p>
              <div className="flex flex-wrap gap-1.5">
                {(fd.main_crops ?? []).map(c => (
                  <span key={c} className="text-[11px] px-2.5 py-1 rounded-full bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{c}</span>
                ))}
              </div>
            </div>
          )}
          {(fd.govt_doc_type || fd.govt_doc_last4) && (
            <div className="mt-4 rounded-lg px-4 py-3" style={{ background: 'var(--color-bg-2)' }}>
              <p className="eyebrow">Government document</p>
              <p className="mt-0.5 text-sm">
                <span className="capitalize">{fd.govt_doc_type}</span>
                {fd.govt_doc_last4 && <> · ends in <span className="font-mono">{fd.govt_doc_last4}</span></>}
              </p>
            </div>
          )}

          {/* Photos */}
          {(p.photos.farmer || p.photos.field || p.photos.govt) && (
            <div className="mt-5">
              <p className="eyebrow mb-2">Photos</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {p.photos.farmer && <Photo label="Farmer" url={p.photos.farmer} />}
                {p.photos.field && <Photo label="Field" url={p.photos.field} />}
                {p.photos.govt && <Photo label="Govt doc" url={p.photos.govt} />}
              </div>
            </div>
          )}
        </>
      )}

      {/* Worker details */}
      {p.target.role === 'worker' && wd && (
        <>
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Cell label="Experience" value={`${wd.experience_years ?? 0} years`} />
            <Cell label="Crew leader" value={wd.is_mukadam ? 'Yes' : 'No'} />
            {wd.is_mukadam && <Cell label="Crew size" value={wd.crew_size?.toString() ?? '—'} />}
          </div>
          {(wd.skills ?? []).length > 0 && (
            <div className="mt-4">
              <p className="eyebrow mb-2">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {(wd.skills ?? []).map(s => (
                  <span key={s} className="text-[11px] px-2.5 py-1 rounded-full bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{s}</span>
                ))}
              </div>
            </div>
          )}
          {p.photos.worker && (
            <div className="mt-5">
              <p className="eyebrow mb-2">Photo</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Photo label="Worker" url={p.photos.worker} />
              </div>
            </div>
          )}
        </>
      )}

      {/* Rejection form */}
      {rejecting && (
        <div className="mt-5 border-t rule pt-5 space-y-3">
          <label className="eyebrow">Rejection reason (shown to applicant)</label>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="field"
            placeholder="e.g. Photo of govt doc is blurry — please re-register with a clearer image." />
          <div className="flex gap-3">
            <button onClick={reject} disabled={loading} className="btn-3d-danger" style={{ padding: '10px 18px', fontSize: 13 }}>Confirm reject</button>
            <button onClick={() => { setRejecting(false); setReason('') }} className="btn-3d-ghost" style={{ padding: '10px 18px', fontSize: 13 }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Cell({ label, value, capitalize }: { label: string; value: string; capitalize?: boolean }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className={`mt-1 text-sm font-medium ${capitalize ? 'capitalize' : ''}`}>{value}</p>
    </div>
  )
}

function Photo({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener" className="block">
      <div className="rounded-lg overflow-hidden bg-[color:var(--color-bg-2)] aspect-[4/3]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="h-full w-full object-cover hover:opacity-90 transition" />
      </div>
      <p className="mt-1 text-[10px] uppercase tracking-widest text-[color:var(--color-ink-soft)] font-semibold">{label} ↗</p>
    </a>
  )
}
