import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

type Profile = {
  id: string; full_name: string; phone: string; sv_code: string | null
  role: string; status: string; village: string | null; district: string | null; state: string | null
  created_at: string
}

export default async function MentorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: mentor } = await supabase
    .from('profiles')
    .select('id, full_name, phone, sv_code, role, status, village, district, state, created_at')
    .eq('id', id).eq('role', 'mentor').maybeSingle()

  if (!mentor) notFound()

  const { data: md } = await supabase
    .from('mentor_details')
    .select('expertise, years_experience, bio')
    .eq('profile_id', id).maybeSingle()

  const [{ data: farmersRaw }, { data: workersRaw }] = await Promise.all([
    supabase.from('profiles')
      .select('id, full_name, phone, sv_code, role, status, village, district, state, created_at')
      .eq('created_by', id).eq('role', 'farmer').order('created_at', { ascending: false }),
    supabase.from('profiles')
      .select('id, full_name, phone, sv_code, role, status, village, district, state, created_at')
      .eq('created_by', id).eq('role', 'worker').order('created_at', { ascending: false }),
  ])
  const farmers = (farmersRaw ?? []) as Profile[]
  const workers = (workersRaw ?? []) as Profile[]

  return (
    <div>
      <Link href="/admin/mentors" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← All mentors</Link>
      <p className="mt-4 eyebrow" style={{ color: 'var(--color-leaf)' }}>Mentor · {mentor.sv_code}</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">{mentor.full_name}</h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
        {mentor.phone} · {mentor.village}, {mentor.district}, {mentor.state}
      </p>

      <section className="mt-6 panel p-5 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Cell label="Status" value={mentor.status} capitalize />
          <Cell label="Experience" value={md?.years_experience ? `${md.years_experience} years` : '—'} />
          <Cell label="Farmers" value={farmers.length.toString()} />
          <Cell label="Shramiks" value={workers.length.toString()} />
        </div>
        {(md?.expertise ?? []).length > 0 && (
          <div className="mt-4">
            <p className="eyebrow mb-2">Expertise</p>
            <div className="flex flex-wrap gap-1.5">
              {(md?.expertise ?? []).map((e: string) => (
                <span key={e} className="text-[11px] px-2.5 py-1 rounded-full bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{e}</span>
              ))}
            </div>
          </div>
        )}
        {md?.bio && (
          <div className="mt-4">
            <p className="eyebrow mb-1">Bio</p>
            <p className="text-sm">{md.bio}</p>
          </div>
        )}
      </section>

      <ProfileList title="Farmers registered by this Mentor" rows={farmers} editable />
      <ProfileList title="Shramiks registered by this Mentor" rows={workers} />
    </div>
  )
}

function ProfileList({ title, rows, editable }: { title: string; rows: Profile[]; editable?: boolean }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl sm:text-2xl font-bold mb-4">{title}</h2>
      {rows.length === 0 ? (
        <div className="panel p-8 text-center text-sm text-[color:var(--color-ink-soft)]">None yet.</div>
      ) : (
        <div className="panel overflow-hidden">
          <ul className="divide-y rule">
            {rows.map(r => (
              <li key={r.id} className="px-4 sm:px-5 py-4 flex items-center justify-between gap-3 hover:bg-[color:var(--color-bg-2)]">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={r.full_name} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{r.full_name}</p>
                    <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{r.sv_code} · {r.phone} · {r.village}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusPill status={r.status} />
                  {editable && (
                    <Link href={`/admin/farmers/${r.id}/edit`} className="text-xs text-[color:var(--color-leaf)] hover:underline">Edit</Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function Cell({ label, value, capitalize }: { label: string; value: string; capitalize?: boolean }) {
  return <div><p className="eyebrow">{label}</p><p className={`mt-1 text-sm font-medium ${capitalize ? 'capitalize' : ''}`}>{value}</p></div>
}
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
