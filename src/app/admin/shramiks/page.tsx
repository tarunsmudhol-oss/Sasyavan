import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

type Worker = {
  id: string; full_name: string; phone: string; sv_code: string | null; status: string
  village: string | null; district: string | null; state: string | null; created_at: string
}
type WD = { profile_id: string; skills: string[] | null; experience_years: number | null; is_mukadam: boolean | null; crew_size: number | null; mentor_id: string | null }
type Mentor = { id: string; full_name: string; sv_code: string | null }

export default async function ShramiksPage() {
  const supabase = await createClient()

  const { data: workersRaw } = await supabase
    .from('profiles')
    .select('id, full_name, phone, sv_code, status, village, district, state, created_at')
    .eq('role', 'worker')
    .order('created_at', { ascending: false })

  const workers = (workersRaw ?? []) as Worker[]

  let wdMap: Record<string, WD> = {}
  let mentorMap: Record<string, Mentor> = {}
  if (workers.length > 0) {
    const { data } = await supabase.from('worker_details')
      .select('profile_id, skills, experience_years, is_mukadam, crew_size, mentor_id')
      .in('profile_id', workers.map(w => w.id))
    wdMap = Object.fromEntries((data ?? []).map((d: WD) => [d.profile_id, d]))

    const mentorIds = Array.from(new Set(Object.values(wdMap).map(d => d.mentor_id).filter((x): x is string => !!x)))
    if (mentorIds.length > 0) {
      const { data: ms } = await supabase.from('profiles').select('id, full_name, sv_code').in('id', mentorIds)
      mentorMap = Object.fromEntries((ms ?? []).map((m: Mentor) => [m.id, m]))
    }
  }

  return (
    <div>
      <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Shramiks</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">All Shramiks</h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">Farm workers registered across all mentors.</p>

      {workers.length === 0 ? (
        <div className="mt-8 panel p-10 text-center text-sm text-[color:var(--color-ink-soft)]">No shramiks yet.</div>
      ) : (
        <>
          <div className="mt-8 panel overflow-hidden hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b rule bg-[color:var(--color-bg-2)]">
                <tr className="text-left">
                  <Th>Shramik</Th><Th>Location</Th><Th>Experience</Th><Th>Skills</Th><Th>Mentor</Th><Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {workers.map(w => {
                  const d = wdMap[w.id]
                  const m = d?.mentor_id ? mentorMap[d.mentor_id] : null
                  return (
                    <tr key={w.id} className="border-b rule last:border-0 hover:bg-[color:var(--color-bg-2)]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={w.full_name} />
                          <div>
                            <p className="font-medium">{w.full_name}
                              {d?.is_mukadam && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[color:var(--color-gold)] text-white uppercase">Mukadam</span>}
                            </p>
                            <p className="text-xs text-[color:var(--color-ink-soft)]">{w.sv_code} · {w.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p>{w.village}</p>
                        <p className="text-[color:var(--color-ink-soft)]">{w.district}</p>
                      </td>
                      <td className="px-5 py-4">{d?.experience_years ?? 0} yrs</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(d?.skills ?? []).slice(0, 3).map(s => (
                            <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{s}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {m ? <Link href={`/admin/mentors/${m.id}`} className="text-[color:var(--color-leaf)] hover:underline">{m.full_name}</Link> : '—'}
                      </td>
                      <td className="px-5 py-4"><StatusPill status={w.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-8 md:hidden space-y-3">
            {workers.map(w => {
              const d = wdMap[w.id]
              return (
                <div key={w.id} className="panel p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Avatar name={w.full_name} />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{w.full_name}</p>
                        <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{w.sv_code}</p>
                      </div>
                    </div>
                    <StatusPill status={w.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                    <div><p className="text-[color:var(--color-ink-muted)]">Village</p><p>{w.village}</p></div>
                    <div><p className="text-[color:var(--color-ink-muted)]">Experience</p><p>{d?.experience_years ?? 0} yrs</p></div>
                    <div className="col-span-2"><p className="text-[color:var(--color-ink-muted)]">Skills</p><p className="truncate">{(d?.skills ?? []).join(', ') || '—'}</p></div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) { return <th className="px-5 py-3 eyebrow font-semibold">{children}</th> }
function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
  return <div className="shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-xs font-display font-bold" style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>{initials}</div>
}
function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    pending: { bg: 'rgba(184,134,75,0.15)', fg: 'var(--color-gold-deep)' },
    active: { bg: 'rgba(47,82,64,0.12)', fg: 'var(--color-leaf)' },
    rejected: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
    suspended: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
  }
  const s = map[status] ?? map.pending
  return <span className="inline-block rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest font-bold" style={{ background: s.bg, color: s.fg }}>{status}</span>
}
