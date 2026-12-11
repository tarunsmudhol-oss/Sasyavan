import { createClient } from '@/lib/supabase/server'
import { StatCard, BarChartCard, DonutChartCard, LineChartCard, ListCard, HeroKpiCard, Icon, COLORS } from '@/components/dashboard/cards'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const [
    { count: pendingCount },
    { count: mentorCount },
    { count: farmerCount },
    { count: workerCount },
    { data: profilesAll },
    { data: farmerDetails },
    { data: mentors },
    { data: approvalsAll },
  ] = await Promise.all([
    supabase.from('approval_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'escalated']),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'mentor').eq('status', 'active'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'farmer').eq('status', 'active'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'worker').eq('status', 'active'),
    supabase.from('profiles').select('id, full_name, role, status, created_at, created_by, sv_code').order('created_at', { ascending: false }),
    supabase.from('farmer_details').select('profile_id, farming_mode, land_size_acres, main_crops, mentor_id'),
    supabase.from('profiles').select('id, full_name, sv_code').eq('role', 'mentor'),
    supabase.from('approval_requests').select('status, created_at'),
  ])

  type Profile = { id: string; full_name: string; role: string; status: string; created_at: string; created_by: string | null; sv_code: string | null }
  type FD = { profile_id: string; farming_mode: string | null; land_size_acres: number | null; main_crops: string[] | null; mentor_id: string | null }
  type Mentor = { id: string; full_name: string; sv_code: string | null }

  const profiles = (profilesAll ?? []) as Profile[]
  const details = (farmerDetails ?? []) as FD[]
  const mentorList = (mentors ?? []) as Mentor[]
  const approvals = (approvalsAll ?? []) as { status: string; created_at: string }[]

  // Registrations per month (last 6 months): farmers vs mentors
  const now = new Date()
  const months: { label: string; key: string }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({
      label: d.toLocaleString('en-IN', { month: 'short' }),
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
    })
  }
  const regData = months.map(m => {
    const farmers = profiles.filter(p => p.role === 'farmer' && p.created_at.startsWith(m.key)).length
    const mentorsN = profiles.filter(p => p.role === 'mentor' && p.created_at.startsWith(m.key)).length
    return { label: m.label, Farmers: farmers, Mentors: mentorsN }
  })

  // Farmers by farming mode
  const modeCounts: Record<string, number> = {}
  for (const d of details) {
    const m = (d.farming_mode ?? 'unknown').toString()
    modeCounts[m] = (modeCounts[m] ?? 0) + 1
  }
  const modeColors: Record<string, string> = {
    organic: COLORS.leaf,
    traditional: COLORS.gold,
    modern: COLORS.leafLight,
    unknown: COLORS.muted,
  }
  const modeData = Object.entries(modeCounts).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
    color: modeColors[name] ?? COLORS.muted,
  }))

  // Top mentors by farmer count
  const farmersByMentor: Record<string, number> = {}
  for (const p of profiles) {
    if (p.role === 'farmer' && p.created_by) {
      farmersByMentor[p.created_by] = (farmersByMentor[p.created_by] ?? 0) + 1
    }
  }
  const mentorMap = Object.fromEntries(mentorList.map(m => [m.id, m]))
  const mentorRanking = Object.entries(farmersByMentor)
    .map(([id, count]) => ({ mentor: mentorMap[id], count }))
    .filter(x => x.mentor)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  // Total land under management
  const totalLand = details.reduce((s, d) => s + (Number(d.land_size_acres) || 0), 0)

  // Approvals trend (cumulative over last 7 days)
  const approvalsTrend: { label: string; value: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 36e5)
    const key = d.toISOString().slice(0, 10)
    const count = approvals.filter(a => a.status === 'approved' && a.created_at.slice(0, 10) === key).length
    approvalsTrend.push({ label: d.toLocaleDateString('en-IN', { weekday: 'short' }), value: count })
  }

  const totalActive = (farmerCount ?? 0) + (mentorCount ?? 0) + (workerCount ?? 0)

  return (
    <div>
      <div className="flex items-end justify-between flex-wrap gap-3 mb-6">
        <div>
          <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Admin overview</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold">Platform at a glance</h1>
        </div>
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Pending Approvals" value={pendingCount ?? 0} icon={Icon.check} tint={pendingCount ? 'danger' : 'neutral'} href="/admin/approvals" />
        <StatCard label="Active Mentors" value={mentorCount ?? 0} icon={Icon.users} tint="leaf" href="/admin/mentors" />
        <StatCard label="Active Farmers" value={farmerCount ?? 0} icon={Icon.user} tint="gold" href="/admin/farmers" />
        <StatCard label="Active Shramiks" value={workerCount ?? 0} icon={Icon.tool} tint="leaf" href="/admin/shramiks" />
      </div>

      {/* Chart grid */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <BarChartCard
            title="Registrations Trend"
            subtitle="New farmers vs mentors, last 6 months"
            data={regData.map(d => ({ label: d.label, Farmers: d.Farmers, Mentors: d.Mentors }))}
            bars={[
              { key: 'Farmers', color: COLORS.leaf, label: 'Farmers' },
              { key: 'Mentors', color: COLORS.gold, label: 'Mentors' },
            ]}
            height={280}
          />
        </div>
        <div>
          <DonutChartCard
            title="Farmers by Mode"
            subtitle="Farming approach breakdown"
            data={modeData.length > 0 ? modeData : [{ name: 'No data', value: 1, color: COLORS.muted }]}
            centerLabel="Total"
            centerValue={farmerCount ?? 0}
            height={220}
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <LineChartCard
            title="Approvals this week"
            subtitle="Farmers + mentors + shramiks approved per day"
            data={approvalsTrend}
            lineColor={COLORS.leaf}
            height={200}
          />
        </div>
        <div>
          <HeroKpiCard
            label="Total users on platform"
            value={totalActive}
            caption={`${(totalLand).toFixed(1)} acres under management`}
            trend={{ label: 'Approvals this week', data: approvalsTrend }}
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <ListCard
          title="Top Mentors by Farmer Count"
          subtitle="Who's reaching the most farmers"
          items={mentorRanking.map(r => ({
            label: r.mentor.full_name,
            sublabel: r.mentor.sv_code ?? '',
            value: `${r.count} farmer${r.count === 1 ? '' : 's'}`,
            href: `/admin/mentors/${r.mentor.id}`,
          }))}
          emptyText="No mentor has registered a farmer yet."
        />
        <ListCard
          title="Recent Registrations"
          subtitle="Newest 6 profiles"
          items={profiles.slice(0, 6).map(p => ({
            label: p.full_name,
            sublabel: `${p.role} · ${p.sv_code ?? ''}`,
            value: p.status,
          }))}
          emptyText="No one registered yet."
        />
      </div>
    </div>
  )
}
