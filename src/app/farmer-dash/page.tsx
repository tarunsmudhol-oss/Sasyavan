import Link from 'next/link'
import { requireRole } from '@/lib/auth-helpers'
import { createClient } from '@/lib/supabase/server'
import { StatCard, LineChartCard, HeroKpiCard, ListCard, Card, Icon, COLORS } from '@/components/dashboard/cards'

export default async function FarmerDashboard() {
  const me = await requireRole(['farmer'])
  const supabase = await createClient()

  const { data: details } = await supabase
    .from('farmer_details')
    .select('land_size_acres, farming_mode, main_crops, mentor_id')
    .eq('profile_id', me.id).maybeSingle()

  let mentorLabel: string | null = null
  if (details?.mentor_id) {
    const { data: mentor } = await supabase.from('profiles').select('full_name, sv_code, phone').eq('id', details.mentor_id).maybeSingle()
    mentorLabel = mentor ? `${mentor.full_name} · ${mentor.sv_code}` : null
  }

  // Mock price trend for their primary crop (would come from mandi_prices_cache in real build)
  const primaryCrop = (details?.main_crops ?? [])[0] ?? 'Wheat'
  const priceTrend = Array.from({ length: 7 }, (_, i) => {
    const base = 2200 + Math.sin(i / 2) * 150
    return {
      label: new Date(Date.now() - (6 - i) * 86400e3).toLocaleDateString('en-IN', { weekday: 'short' }),
      value: Math.round(base + (Math.random() - 0.5) * 80),
    }
  })

  // Mock khata income/expense (from khata_entries in real build)
  const khataMonths = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.now() - (5 - i) * 30 * 86400e3)
    return { label: d.toLocaleString('en-IN', { month: 'short' }), income: 0, expense: 0 }
  })

  const land = Number(details?.land_size_acres) || 0

  return (
    <div>
      <div className="flex items-end justify-between flex-wrap gap-3 mb-6">
        <div>
          <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Namaste</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold">{me.full_name}</h1>
          <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
            {me.village} · {me.district} · {me.state}
            {mentorLabel && <> · Mentor: {mentorLabel}</>}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Land" value={`${land} ac`} icon={Icon.map} tint="leaf" caption={details?.farming_mode ?? '—'} />
        <StatCard label="Primary Crop" value={primaryCrop} icon={Icon.user} tint="gold" />
        <StatCard label="Today's Mandi" value={`₹${priceTrend[priceTrend.length - 1].value}`} icon={Icon.trending} tint="leaf" caption={`per quintal`} />
        <StatCard label="Crops Tracked" value={(details?.main_crops ?? []).length} icon={Icon.chart} tint="gold" />
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <LineChartCard
            title={`${primaryCrop} — Mandi Price Trend`}
            subtitle="Last 7 days, average across your district"
            data={priceTrend}
            lineColor={COLORS.leaf}
            height={260}
            action={<Link href="/prices" className="text-xs text-[color:var(--color-leaf)] hover:underline">All markets →</Link>}
          />
        </div>
        <HeroKpiCard
          label="This month's net"
          value="₹0"
          caption="Add income & expenses in Khata"
          trend={{ label: 'last 7 days', data: priceTrend }}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card title="My Crops" subtitle="What you're growing this season">
          {(details?.main_crops ?? []).length === 0 ? (
            <p className="text-sm text-[color:var(--color-ink-soft)] text-center py-8">No crops set yet. Ask your mentor to update.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(details?.main_crops ?? []).map(c => (
                <span key={c} className="px-3 py-1.5 rounded-full text-sm font-medium" style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>{c}</span>
              ))}
            </div>
          )}
        </Card>
        <ListCard
          title="Quick Actions"
          subtitle="Daily tools"
          items={[
            { label: 'Check today\'s Mandi Prices', sublabel: 'Live Agmarknet data', value: '→', href: '/prices' },
            { label: 'Log income / expense', sublabel: 'Khata ledger', value: '→', href: '/khata' },
            { label: 'Ask Sahay AI', sublabel: 'Farming advice in your language', value: '→', href: '/sahay' },
            { label: 'Browse Sasyavan Mart', sublabel: 'Sell direct to buyers', value: '→', href: '/mart' },
          ]}
        />
      </div>

      <div className="mt-6">
        <Card title="Monthly P&L (coming soon)" subtitle="Income vs expense per month — add Khata entries to populate">
          <div className="h-48 flex items-center justify-center text-sm text-[color:var(--color-ink-soft)]">
            Chart will populate once you start logging entries in Khata
          </div>
          <div className="grid grid-cols-6 gap-2">
            {khataMonths.map(m => (
              <div key={m.label} className="text-center">
                <p className="text-xs text-[color:var(--color-ink-muted)]">{m.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
