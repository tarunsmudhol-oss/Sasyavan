import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

type Farmer = {
  id: string; full_name: string; phone: string; sv_code: string | null; status: string
  village: string | null; district: string | null; state: string | null; created_at: string
}
type FD = { profile_id: string; land_size_acres: number | null; farming_mode: string | null; main_crops: string[] | null; mentor_id: string | null }
type Mentor = { id: string; full_name: string; sv_code: string | null }

export default async function FarmersPage() {
  const supabase = await createClient()

  const { data: farmersRaw } = await supabase
    .from('profiles')
    .select('id, full_name, phone, sv_code, status, village, district, state, created_at')
    .eq('role', 'farmer')
    .order('created_at', { ascending: false })

  const farmers = (farmersRaw ?? []) as Farmer[]

  let fdMap: Record<string, FD> = {}
  let mentorMap: Record<string, Mentor> = {}
  if (farmers.length > 0) {
    const { data } = await supabase.from('farmer_details')
      .select('profile_id, land_size_acres, farming_mode, main_crops, mentor_id')
      .in('profile_id', farmers.map(f => f.id))
    fdMap = Object.fromEntries((data ?? []).map((d: FD) => [d.profile_id, d]))

    const mentorIds = Array.from(new Set(Object.values(fdMap).map(d => d.mentor_id).filter((x): x is string => !!x)))
    if (mentorIds.length > 0) {
      const { data: ms } = await supabase.from('profiles').select('id, full_name, sv_code').in('id', mentorIds)
      mentorMap = Object.fromEntries((ms ?? []).map((m: Mentor) => [m.id, m]))
    }
  }

  return (
    <div>
      <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Farmers</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">All Farmers</h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">Browse every farmer across all mentors. Click Edit to fix typos or update details.</p>

      {farmers.length === 0 ? (
        <div className="mt-8 panel p-10 text-center text-sm text-[color:var(--color-ink-soft)]">No farmers registered yet.</div>
      ) : (
        <>
          <div className="mt-8 panel overflow-hidden hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b rule bg-[color:var(--color-bg-2)]">
                <tr className="text-left">
                  <Th>Farmer</Th><Th>Location</Th><Th>Land · Mode</Th><Th>Crops</Th><Th>Mentor</Th><Th>Status</Th><Th>{''}</Th>
                </tr>
              </thead>
              <tbody>
                {farmers.map(f => {
                  const d = fdMap[f.id]
                  const m = d?.mentor_id ? mentorMap[d.mentor_id] : null
                  return (
                    <tr key={f.id} className="border-b rule last:border-0 hover:bg-[color:var(--color-bg-2)] cursor-pointer">
                      <td className="px-5 py-4">
                        <Link href={`/admin/farmers/${f.id}`} className="flex items-center gap-3">
                          <Avatar name={f.full_name} />
                          <div>
                            <p className="font-medium">{f.full_name}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)]">{f.sv_code} · {f.phone}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p>{f.village ?? '—'}</p>
                        <p className="text-[color:var(--color-ink-soft)]">{f.district}, {f.state}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p>{d?.land_size_acres ? `${d.land_size_acres} ac` : '—'}</p>
                        <p className="text-[color:var(--color-ink-soft)] capitalize">{d?.farming_mode ?? ''}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(d?.main_crops ?? []).slice(0, 2).map(c => (
                            <span key={c} className="text-[10px] px-2 py-0.5 rounded bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{c}</span>
                          ))}
                          {(d?.main_crops?.length ?? 0) > 2 && <span className="text-[10px] text-[color:var(--color-ink-soft)]">+{(d?.main_crops?.length ?? 0) - 2}</span>}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {m ? (
                          <Link href={`/admin/mentors/${m.id}`} className="text-[color:var(--color-leaf)] hover:underline">{m.full_name}</Link>
                        ) : <span className="text-[color:var(--color-ink-soft)]">—</span>}
                      </td>
                      <td className="px-5 py-4"><StatusPill status={f.status} /></td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center gap-3 justify-end">
                          <Link href={`/admin/farmers/${f.id}`} className="text-xs text-[color:var(--color-leaf)] hover:underline whitespace-nowrap">View</Link>
                          <Link href={`/admin/farmers/${f.id}/edit`} className="text-xs text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)] whitespace-nowrap">Edit</Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-8 md:hidden space-y-3">
            {farmers.map(f => {
              const d = fdMap[f.id]
              const m = d?.mentor_id ? mentorMap[d.mentor_id] : null
              return (
                <Link key={f.id} href={`/admin/farmers/${f.id}`} className="panel p-4 block">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <Avatar name={f.full_name} />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{f.full_name}</p>
                        <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{f.sv_code}</p>
                      </div>
                    </div>
                    <StatusPill status={f.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                    <div><p className="text-[color:var(--color-ink-muted)]">Location</p><p>{f.village}, {f.district}</p></div>
                    <div><p className="text-[color:var(--color-ink-muted)]">Land</p><p>{d?.land_size_acres ? `${d.land_size_acres} ac` : '—'}</p></div>
                    <div><p className="text-[color:var(--color-ink-muted)]">Mentor</p><p className="truncate">{m?.full_name ?? '—'}</p></div>
                    <div className="text-right"><span className="text-[color:var(--color-leaf)]">View →</span></div>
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
