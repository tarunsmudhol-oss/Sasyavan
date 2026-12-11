import Link from 'next/link'
import { requireRole } from '@/lib/auth-helpers'
import { createClient } from '@/lib/supabase/server'

type FarmerRow = {
  id: string
  full_name: string
  sv_code: string | null
  status: string
  village: string | null
  district: string | null
  state: string | null
  phone: string
  created_at: string
}
type FarmerDetails = {
  profile_id: string
  land_size_acres: number | null
  farming_mode: string | null
  main_crops: string[] | null
  photo_url: string | null
  field_photo_url: string | null
}
type WorkerRow = FarmerRow
type WorkerDetails = {
  profile_id: string
  skills: string[] | null
  experience_years: number | null
  is_mukadam: boolean | null
  crew_size: number | null
  photo_url?: string | null
}

export default async function MentorPage() {
  const me = await requireRole(['mentor'])
  const supabase = await createClient()

  const { data: farmersRaw } = await supabase
    .from('profiles')
    .select('id, full_name, sv_code, status, village, district, state, phone, created_at')
    .eq('created_by', me.id).eq('role', 'farmer')
    .order('created_at', { ascending: false }).limit(50)

  const { data: workersRaw } = await supabase
    .from('profiles')
    .select('id, full_name, sv_code, status, village, district, state, phone, created_at')
    .eq('created_by', me.id).eq('role', 'worker')
    .order('created_at', { ascending: false }).limit(50)

  const farmers = (farmersRaw ?? []) as FarmerRow[]
  const workers = (workersRaw ?? []) as WorkerRow[]

  let farmerDetails: Record<string, FarmerDetails> = {}
  let workerDetails: Record<string, WorkerDetails> = {}

  if (farmers.length > 0) {
    const { data } = await supabase
      .from('farmer_details')
      .select('profile_id, land_size_acres, farming_mode, main_crops, photo_url, field_photo_url')
      .in('profile_id', farmers.map(f => f.id))
    farmerDetails = Object.fromEntries((data ?? []).map((d: FarmerDetails) => [d.profile_id, d]))
  }
  if (workers.length > 0) {
    const { data } = await supabase
      .from('worker_details')
      .select('profile_id, skills, experience_years, is_mukadam, crew_size, photo_url')
      .in('profile_id', workers.map(w => w.id))
    workerDetails = Object.fromEntries((data ?? []).map((d: WorkerDetails) => [d.profile_id, d]))
  }

  // Generate signed URLs for all photos in one batch per bucket
  const allPaths = [
    ...Object.values(farmerDetails).flatMap(d => [d.photo_url, d.field_photo_url]),
    ...Object.values(workerDetails).map(d => d.photo_url),
  ].filter((p): p is string => !!p)

  const signedMap: Record<string, string> = {}
  if (allPaths.length > 0) {
    const { data: signed } = await supabase.storage.from('farmer-docs').createSignedUrls(allPaths, 3600)
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) signedMap[s.path] = s.signedUrl
    }
  }

  const activeFarmers = farmers.filter(f => f.status === 'active').length
  const activeWorkers = workers.filter(w => w.status === 'active').length
  const pendingAll = [...farmers, ...workers].filter(x => x.status === 'pending').length

  return (
    <div className="min-h-screen">
      <header className="border-b rule bg-[color:var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-baseline gap-2">
            <Link href="/mentor" className="font-display text-lg sm:text-xl font-bold">Sasyavan</Link>
            <span className="text-xs text-[color:var(--color-ink-soft)] hidden sm:inline">· Mentor · {me.sv_code}</span>
          </div>
          <form action="/api/logout" method="post">
            <button className="btn-3d-ghost" style={{ padding: '8px 16px', fontSize: 13 }}>Logout</button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Mentor dashboard</p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold">Namaste, {me.full_name.split(' ')[0]}</h1>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
          {me.village} · {me.district} · {me.state}
        </p>

        <section className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Stat label="My Farmers" value={activeFarmers} caption="active" />
          <Stat label="My Shramiks" value={activeWorkers} caption="active" />
          <Stat label="Pending" value={pendingAll} caption="awaiting admin" accent={pendingAll ? 'gold' : 'muted'} />
          <Stat label="Total" value={farmers.length + workers.length} caption="registered by you" />
        </section>

        <section className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link href="/mentor/add-farmer" className="btn-big">+ Add a Farmer</Link>
          <Link href="/mentor/add-worker" className="btn-big btn-big-gold">+ Add a Shramik</Link>
        </section>

        {/* Farmers */}
        <section className="mt-12">
          <div className="mb-4">
            <h2 className="font-display text-2xl font-bold">My Farmers</h2>
            <p className="text-sm text-[color:var(--color-ink-soft)]">Farmers you&rsquo;ve registered. Admin must approve each one.</p>
          </div>

          {farmers.length === 0 ? (
            <EmptyPanel action="+ Add a Farmer" />
          ) : (
            <>
              {/* Desktop table */}
              <div className="panel overflow-hidden hidden md:block">
                <table className="w-full text-sm">
                  <thead className="border-b rule bg-[color:var(--color-bg-2)]">
                    <tr className="text-left">
                      <Th>Farmer</Th>
                      <Th>Location</Th>
                      <Th>Land</Th>
                      <Th>Crops</Th>
                      <Th>Field</Th>
                      <Th>Status</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {farmers.map((f) => {
                      const d = farmerDetails[f.id]
                      const photoUrl = d?.photo_url ? signedMap[d.photo_url] : null
                      const fieldUrl = d?.field_photo_url ? signedMap[d.field_photo_url] : null
                      return (
                        <tr key={f.id} className="border-b rule last:border-0 hover:bg-[color:var(--color-bg-2)]">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={f.full_name} photoUrl={photoUrl} />
                              <div>
                                <p className="font-medium">{f.full_name}</p>
                                <p className="text-xs text-[color:var(--color-ink-soft)]">{f.sv_code} · {f.phone}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <p>{f.village ?? '—'}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)]">{f.district}, {f.state}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p>{d?.land_size_acres ? `${d.land_size_acres} acres` : '—'}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)] capitalize">{d?.farming_mode ?? ''}</p>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1">
                              {(d?.main_crops ?? []).slice(0, 3).map(c => (
                                <span key={c} className="text-[10px] px-2 py-0.5 rounded bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{c}</span>
                              ))}
                              {(d?.main_crops?.length ?? 0) > 3 && (
                                <span className="text-[10px] text-[color:var(--color-ink-soft)]">+{(d?.main_crops?.length ?? 0) - 3}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <FieldThumb url={fieldUrl} />
                          </td>
                          <td className="px-5 py-4"><StatusPill status={f.status} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden space-y-3">
                {farmers.map((f) => {
                  const d = farmerDetails[f.id]
                  const photoUrl = d?.photo_url ? signedMap[d.photo_url] : null
                  const fieldUrl = d?.field_photo_url ? signedMap[d.field_photo_url] : null
                  return (
                    <div key={f.id} className="panel p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Avatar name={f.full_name} photoUrl={photoUrl} />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{f.full_name}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{f.sv_code}</p>
                          </div>
                        </div>
                        <StatusPill status={f.status} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div><p className="text-[color:var(--color-ink-muted)]">Location</p><p>{f.village}, {f.district}</p></div>
                        <div><p className="text-[color:var(--color-ink-muted)]">Phone</p><p>{f.phone}</p></div>
                        <div><p className="text-[color:var(--color-ink-muted)]">Land</p><p>{d?.land_size_acres ? `${d.land_size_acres} acres · ${d.farming_mode}` : '—'}</p></div>
                        <div><p className="text-[color:var(--color-ink-muted)]">Crops</p><p className="truncate">{(d?.main_crops ?? []).join(', ') || '—'}</p></div>
                      </div>
                      {fieldUrl && (
                        <div className="mt-3">
                          <p className="text-[color:var(--color-ink-muted)] text-xs mb-1">Field</p>
                          <FieldThumb url={fieldUrl} large />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>

        {/* Workers */}
        <section className="mt-10">
          <div className="mb-4">
            <h2 className="font-display text-2xl font-bold">My Shramiks</h2>
            <p className="text-sm text-[color:var(--color-ink-soft)]">Farm workers registered under you.</p>
          </div>

          {workers.length === 0 ? (
            <EmptyPanel action="+ Add a Shramik" />
          ) : (
            <>
              <div className="panel overflow-hidden hidden md:block">
                <table className="w-full text-sm">
                  <thead className="border-b rule bg-[color:var(--color-bg-2)]">
                    <tr className="text-left">
                      <Th>Shramik</Th>
                      <Th>Location</Th>
                      <Th>Experience</Th>
                      <Th>Skills</Th>
                      <Th>Status</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {workers.map((w) => {
                      const d = workerDetails[w.id]
                      const photoUrl = d?.photo_url ? signedMap[d.photo_url] : null
                      return (
                        <tr key={w.id} className="border-b rule last:border-0 hover:bg-[color:var(--color-bg-2)]">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={w.full_name} photoUrl={photoUrl} />
                              <div>
                                <p className="font-medium">{w.full_name}
                                  {d?.is_mukadam && (
                                    <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[color:var(--color-gold)] text-white uppercase">Mukadam</span>
                                  )}
                                </p>
                                <p className="text-xs text-[color:var(--color-ink-soft)]">{w.sv_code} · {w.phone}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <p>{w.village}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)]">{w.district}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p>{d?.experience_years ?? 0} years</p>
                            {d?.is_mukadam && <p className="text-xs text-[color:var(--color-ink-soft)]">Crew: {d.crew_size}</p>}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1">
                              {(d?.skills ?? []).slice(0, 3).map(s => (
                                <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{s}</span>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-4"><StatusPill status={w.status} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden space-y-3">
                {workers.map((w) => {
                  const d = workerDetails[w.id]
                  const photoUrl = d?.photo_url ? signedMap[d.photo_url] : null
                  return (
                    <div key={w.id} className="panel p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Avatar name={w.full_name} photoUrl={photoUrl} />
                          <div className="min-w-0">
                            <p className="font-medium truncate">{w.full_name}</p>
                            <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{w.sv_code}</p>
                          </div>
                        </div>
                        <StatusPill status={w.status} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div><p className="text-[color:var(--color-ink-muted)]">Village</p><p>{w.village}</p></div>
                        <div><p className="text-[color:var(--color-ink-muted)]">Experience</p><p>{d?.experience_years ?? 0} years</p></div>
                        <div className="col-span-2"><p className="text-[color:var(--color-ink-muted)]">Skills</p><p className="truncate">{(d?.skills ?? []).join(', ') || '—'}</p></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-5 py-3 eyebrow font-semibold">{children}</th>
}

function Stat({ label, value, caption, accent }: { label: string; value: number; caption: string; accent?: 'gold' | 'muted' }) {
  const color = accent === 'gold' ? 'var(--color-gold)' : undefined
  return (
    <div className="stat">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-display text-2xl sm:text-3xl font-bold" style={color ? { color } : undefined}>{value}</p>
      <p className="text-xs text-[color:var(--color-ink-soft)]">{caption}</p>
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; bg: string; fg: string }> = {
    pending: { label: 'Pending', bg: 'rgba(184,134,75,0.15)', fg: 'var(--color-gold-deep)' },
    active: { label: 'Active', bg: 'rgba(47,82,64,0.12)', fg: 'var(--color-leaf)' },
    rejected: { label: 'Rejected', bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
    suspended: { label: 'Suspended', bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
  }
  const { label, bg, fg } = map[status] ?? map.pending
  return (
    <span className="inline-block rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest font-bold whitespace-nowrap"
      style={{ background: bg, color: fg }}>
      {label}
    </span>
  )
}

function Avatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
  if (photoUrl) {
    return (
      <div className="shrink-0 h-10 w-10 rounded-full overflow-hidden relative" style={{ background: 'var(--color-leaf-soft)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
      </div>
    )
  }
  return (
    <div className="shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-sm font-display font-bold"
      style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>
      {initials}
    </div>
  )
}

function FieldThumb({ url, large }: { url: string | null; large?: boolean }) {
  if (!url) return <span className="text-xs text-[color:var(--color-ink-muted)]">—</span>
  const size = large ? 'h-24 w-full' : 'h-10 w-14'
  return (
    <div className={`${size} rounded overflow-hidden bg-[color:var(--color-bg-2)]`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="field" className="h-full w-full object-cover" />
    </div>
  )
}

function EmptyPanel({ action }: { action: string }) {
  return (
    <div className="panel p-8 sm:p-12 text-center">
      <p className="text-sm text-[color:var(--color-ink-soft)]">
        None yet. Tap <strong className="text-[color:var(--color-ink)]">{action}</strong> above.
      </p>
    </div>
  )
}

