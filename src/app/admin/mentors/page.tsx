import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

type Mentor = {
  id: string; full_name: string; phone: string; sv_code: string | null
  status: string; village: string | null; district: string | null; state: string | null
}

export default async function MentorsPage() {
  const supabase = await createClient()

  const { data: mentorsRaw } = await supabase
    .from('profiles')
    .select('id, full_name, phone, sv_code, status, village, district, state')
    .eq('role', 'mentor')
    .order('created_at', { ascending: false })

  const mentors = (mentorsRaw ?? []) as Mentor[]

  // Count farmers per mentor
  let countMap: Record<string, { farmers: number; workers: number }> = {}
  if (mentors.length > 0) {
    const ids = mentors.map(m => m.id)
    const [fRes, wRes] = await Promise.all([
      supabase.from('profiles').select('created_by').eq('role', 'farmer').in('created_by', ids),
      supabase.from('profiles').select('created_by').eq('role', 'worker').in('created_by', ids),
    ])
    countMap = Object.fromEntries(ids.map(id => [id, { farmers: 0, workers: 0 }]))
    for (const r of fRes.data ?? []) if (r.created_by) countMap[r.created_by].farmers++
    for (const r of wRes.data ?? []) if (r.created_by) countMap[r.created_by].workers++
  }

  return (
    <div>
      <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Mentors</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">All Mentors</h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">Click a mentor to see the farmers and shramiks they&rsquo;ve registered.</p>

      {mentors.length === 0 ? (
        <div className="mt-8 panel p-10 text-center text-sm text-[color:var(--color-ink-soft)]">
          No mentors yet.
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-8 panel overflow-hidden hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b rule bg-[color:var(--color-bg-2)]">
                <tr className="text-left">
                  <Th>Mentor</Th>
                  <Th>Location</Th>
                  <Th>Farmers</Th>
                  <Th>Shramiks</Th>
                  <Th>Status</Th>
                  <Th>{''}</Th>
                </tr>
              </thead>
              <tbody>
                {mentors.map(m => {
                  const c = countMap[m.id] ?? { farmers: 0, workers: 0 }
                  return (
                    <tr key={m.id} className="border-b rule last:border-0 hover:bg-[color:var(--color-bg-2)]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.full_name} />
                          <div>
                            <p className="font-medium">{m.full_name}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)]">{m.sv_code} · {m.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p>{m.village ?? '—'}</p>
                        <p className="text-[color:var(--color-ink-soft)]">{m.district}, {m.state}</p>
                      </td>
                      <td className="px-5 py-4 font-display text-base font-bold text-[color:var(--color-leaf)]">{c.farmers}</td>
                      <td className="px-5 py-4 font-display text-base font-bold text-[color:var(--color-gold)]">{c.workers}</td>
                      <td className="px-5 py-4"><StatusPill status={m.status} /></td>
                      <td className="px-5 py-4 text-right">
                        <Link href={`/admin/mentors/${m.id}`} className="text-xs text-[color:var(--color-leaf)] hover:underline whitespace-nowrap">View →</Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="mt-8 md:hidden space-y-3">
            {mentors.map(m => {
              const c = countMap[m.id] ?? { farmers: 0, workers: 0 }
              return (
                <Link key={m.id} href={`/admin/mentors/${m.id}`} className="panel p-4 block">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Avatar name={m.full_name} />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{m.full_name}</p>
                        <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{m.sv_code} · {m.phone}</p>
                      </div>
                    </div>
                    <StatusPill status={m.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div><p className="text-[color:var(--color-ink-muted)]">Farmers</p><p className="font-display text-lg font-bold text-[color:var(--color-leaf)]">{c.farmers}</p></div>
                    <div><p className="text-[color:var(--color-ink-muted)]">Shramiks</p><p className="font-display text-lg font-bold text-[color:var(--color-gold)]">{c.workers}</p></div>
                    <div><p className="text-[color:var(--color-ink-muted)]">Location</p><p className="truncate">{m.district}</p></div>
                  </div>
                </Link>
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
  return <div className="shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-sm font-display font-bold" style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>{initials}</div>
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
