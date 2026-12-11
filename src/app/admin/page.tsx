import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const [
    { count: pendingCount },
    { count: mentorCount },
    { count: farmerCount },
    { count: workerCount },
    { count: totalFarmers },
    { count: totalMentors },
    { data: recent },
  ] = await Promise.all([
    supabase.from('approval_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'escalated']),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'mentor').eq('status', 'active'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'farmer').eq('status', 'active'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'worker').eq('status', 'active'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'farmer'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'mentor'),
    supabase.from('approval_requests')
      .select('id, request_type, status, created_at, target:profiles!approval_requests_target_profile_id_fkey(full_name, sv_code, role)')
      .order('created_at', { ascending: false })
      .limit(8),
  ])

  type RecentRow = {
    id: string
    request_type: string
    status: string
    created_at: string
    target: { full_name: string; sv_code: string | null; role: string } | null
  }
  const recentRows = (recent ?? []) as unknown as RecentRow[]

  return (
    <div>
      <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Admin dashboard</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">Overview</h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">Snapshot of the platform. Use the sidebar to drill in.</p>

      <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Pending approvals" value={pendingCount ?? 0} href="/admin/approvals" accent={pendingCount ? 'danger' : 'muted'} />
        <StatTile label="Active Mentors" value={mentorCount ?? 0} href="/admin/mentors" accent="gold" />
        <StatTile label="Active Farmers" value={farmerCount ?? 0} href="/admin/farmers" accent="gold" />
        <StatTile label="Active Shramiks" value={workerCount ?? 0} href="/admin/shramiks" accent="gold" />
      </section>

      <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="stat">
          <p className="eyebrow">Total Mentors</p>
          <p className="mt-2 font-display text-2xl font-bold">{totalMentors ?? 0}</p>
          <p className="text-xs text-[color:var(--color-ink-soft)]">including pending &amp; suspended</p>
        </div>
        <div className="stat">
          <p className="eyebrow">Total Farmers</p>
          <p className="mt-2 font-display text-2xl font-bold">{totalFarmers ?? 0}</p>
          <p className="text-xs text-[color:var(--color-ink-soft)]">including pending &amp; suspended</p>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between mb-4">
          <h2 className="font-display text-2xl font-bold">Recent activity</h2>
          <Link href="/admin/approvals" className="text-sm text-[color:var(--color-leaf)] hover:underline">Approvals →</Link>
        </div>
        <div className="panel overflow-hidden">
          {recentRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-[color:var(--color-ink-soft)]">No activity yet.</div>
          ) : (
            <ul className="divide-y rule">
              {recentRows.map(r => (
                <li key={r.id} className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {r.target?.full_name ?? 'Unknown'}
                      <span className="ml-2 text-xs text-[color:var(--color-ink-soft)]">
                        {r.target?.sv_code} · {r.request_type.replace('_', ' ')}
                      </span>
                    </p>
                    <p className="text-xs text-[color:var(--color-ink-muted)]">{new Date(r.created_at).toLocaleString('en-IN')}</p>
                  </div>
                  <StatusPill status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

function StatTile({ label, value, href, accent }: { label: string; value: number; href: string; accent: 'danger' | 'gold' | 'muted' }) {
  const color = accent === 'danger' ? 'var(--color-danger)' : accent === 'gold' ? 'var(--color-gold)' : 'var(--color-ink-muted)'
  return (
    <Link href={href} className="stat hover:border-[color:var(--color-leaf)] transition block">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-display text-2xl sm:text-3xl font-bold" style={{ color }}>{value}</p>
    </Link>
  )
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    pending: { bg: 'rgba(184,134,75,0.15)', fg: 'var(--color-gold-deep)' },
    approved: { bg: 'rgba(47,82,64,0.12)', fg: 'var(--color-leaf)' },
    rejected: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
    escalated: { bg: 'rgba(184,134,75,0.15)', fg: 'var(--color-gold-deep)' },
  }
  const s = map[status] ?? map.pending
  return (
    <span className="inline-block rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest font-bold"
      style={{ background: s.bg, color: s.fg }}>{status}</span>
  )
}
