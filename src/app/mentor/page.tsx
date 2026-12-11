import { requireRole } from '@/lib/auth-helpers'
import { createClient } from '@/lib/supabase/server'
import { StatCard, BarChartCard, DonutChartCard, ListCard, HeroKpiCard, Icon, COLORS } from '@/components/dashboard/cards'

export default async function MentorDashboard() {
  const me = await requireRole(['mentor'])
  const supabase = await createClient()

  const [{ data: farmersRaw }, { data: workersRaw }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, sv_code, phone, status, village, district, created_at')
      .eq('created_by', me.id).eq('role', 'farmer').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, full_name, sv_code, phone, status, village, district, created_at')
      .eq('created_by', me.id).eq('role', 'worker').order('created_at', { ascending: false }),
  ])

  type Profile = { id: string; full_name: string; sv_code: string | null; phone: string; status: string; village: string | null; district: string | null; created_at: string }
  type FD = { profile_id: string; land_size_acres: number | null; farming_mode: string | null; main_crops: string[] | null }

  const farmers = (farmersRaw ?? []) as Profile[]
  const workers = (workersRaw ?? []) as Profile[]

  let details: FD[] = []
  if (farmers.length > 0) {
    const { data } = await supabase.from('farmer_details')
      .select('profile_id, land_size_acres, farming_mode, main_crops')
      .in('profile_id', farmers.map(f => f.id))
    details = (data ?? []) as FD[]
  }

  const active = farmers.filter(f => f.status === 'active').length
  const pending = farmers.filter(f => f.status === 'pending').length
  const totalLand = details.reduce((s, d) => s + (Number(d.land_size_acres) || 0), 0)

  const statusData = [
    { name: 'Active', value: farmers.filter(f => f.status === 'active').length, color: COLORS.leaf },
    { name: 'Pending', value: farmers.filter(f => f.status === 'pending').length, color: COLORS.gold },
    { name: 'Rejected', value: farmers.filter(f => f.status === 'rejected').length, color: COLORS.danger },
    { name: 'Suspended', value: farmers.filter(f => f.status === 'suspended').length, color: COLORS.muted },
  ].filter(d => d.value > 0)

  const now = new Date()
  const months: { label: string; key: string }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({ label: d.toLocaleString('en-IN', { month: 'short' }), key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })
  }
  const regData = months.map(m => ({
    label: m.label,
    Farmers: farmers.filter(f => f.created_at.startsWith(m.key)).length,
    Shramiks: workers.filter(w => w.created_at.startsWith(m.key)).length,
  }))

  const farmerLandList = farmers
    .map(f => {
      const d = details.find(x => x.profile_id === f.id)
      return { farmer: f, land: Number(d?.land_size_acres) || 0, crops: d?.main_crops ?? [] }
    })
    .sort((a, b) => b.land - a.land)
    .slice(0, 6)

  const cropCounts: Record<string, number> = {}
  for (const d of details) for (const c of d.main_crops ?? []) cropCounts[c] = (cropCounts[c] ?? 0) + 1
  const topCrops = Object.entries(cropCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

  return (
    <div>
      <div className="flex items-end justify-between flex-wrap gap-3 mb-6">
        <div>
          <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Mentor dashboard</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold">Namaste, {me.full_name.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">{me.village} · {me.district} · {me.state}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="My Farmers" value={farmers.length} icon={Icon.user} tint="leaf" caption={`${active} active`} />
        <StatCard label="My Shramiks" value={workers.length} icon={Icon.tool} tint="gold" />
        <StatCard label="Pending Review" value={pending} icon={Icon.check} tint={pending ? 'danger' : 'neutral'} />
        <StatCard label="Land Managed" value={`${totalLand.toFixed(1)} ac`} icon={Icon.map} tint="leaf" />
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <BarChartCard
            title="My Registrations"
            subtitle="Farmers and shramiks you added — last 6 months"
            data={regData}
            bars={[
              { key: 'Farmers', color: COLORS.leaf, label: 'Farmers' },
              { key: 'Shramiks', color: COLORS.gold, label: 'Shramiks' },
            ]}
            height={280}
          />
        </div>
        <DonutChartCard
          title="Farmer Status"
          subtitle="Approval breakdown"
          data={statusData.length > 0 ? statusData : [{ name: 'No data', value: 1, color: COLORS.muted }]}
          centerLabel="Total"
          centerValue={farmers.length}
          height={220}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <ListCard
            title="Top Farmers by Land"
            subtitle="Biggest holdings you manage"
            items={farmerLandList.map(x => ({
              label: x.farmer.full_name,
              sublabel: `${x.farmer.sv_code} · ${x.farmer.village} · ${x.crops.join(', ') || 'no crops set'}`,
              value: `${x.land} ac`,
            }))}
            emptyText="No farmers added yet."
          />
        </div>
        <div className="space-y-4">
          <HeroKpiCard
            label="Land managed"
            value={`${totalLand.toFixed(1)} ac`}
            caption={`Across ${farmers.length} farmer${farmers.length === 1 ? '' : 's'}`}
          />
          <div className="panel p-5">
            <h3 className="font-display text-sm font-bold mb-3">Top Crops</h3>
            {topCrops.length === 0 ? (
              <p className="text-xs text-[color:var(--color-ink-soft)] text-center py-4">No crop data</p>
            ) : (
              <div className="space-y-2">
                {topCrops.map(([crop, n]) => {
                  const max = topCrops[0][1]
                  const pct = (n / max) * 100
                  return (
                    <div key={crop}>
                      <div className="flex justify-between text-xs mb-1">
                        <span>{crop}</span><span className="font-medium">{n}</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-bg-2)' }}>
                        <div className="h-full" style={{ width: `${pct}%`, background: 'var(--color-leaf)' }}></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
