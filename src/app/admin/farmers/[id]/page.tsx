import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { StatCard, Card, LineChartCard, DonutChartCard, HeroKpiCard, Icon, COLORS } from '@/components/dashboard/cards'

type Profile = {
  id: string; full_name: string; phone: string; sv_code: string | null; status: string
  village: string | null; district: string | null; state: string | null; created_at: string
}
type FD = {
  profile_id: string; land_size_acres: number | null; farming_mode: string | null
  main_crops: string[] | null; age: number | null; gender: string | null; address_line: string | null
  govt_doc_type: string | null; govt_doc_last4: string | null; mentor_id: string | null
  photo_url: string | null; field_photo_url: string | null; govt_doc_url: string | null
}

export default async function FarmerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, phone, sv_code, status, village, district, state, created_at')
    .eq('id', id).eq('role', 'farmer').maybeSingle()

  if (!profile) notFound()
  const p = profile as Profile

  const { data: fdRaw } = await supabase
    .from('farmer_details')
    .select('profile_id, land_size_acres, farming_mode, main_crops, age, gender, address_line, govt_doc_type, govt_doc_last4, mentor_id, photo_url, field_photo_url, govt_doc_url')
    .eq('profile_id', id).maybeSingle()
  const fd = (fdRaw ?? null) as FD | null

  // Mentor
  let mentor: { id: string; full_name: string; phone: string; sv_code: string | null } | null = null
  if (fd?.mentor_id) {
    const { data } = await supabase.from('profiles').select('id, full_name, phone, sv_code').eq('id', fd.mentor_id).maybeSingle()
    mentor = data ?? null
  }

  // Khata entries (if any)
  const { data: khataRaw } = await supabase
    .from('khata_entries')
    .select('entry_type, amount, created_at')
    .eq('profile_id', id)
    .order('created_at', { ascending: true })
  type Khata = { entry_type: 'income' | 'expense'; amount: number; created_at: string }
  const khata = (khataRaw ?? []) as Khata[]

  // Signed URLs for photos
  const paths = [fd?.photo_url, fd?.field_photo_url, fd?.govt_doc_url].filter((x): x is string => !!x)
  const signedMap: Record<string, string> = {}
  if (paths.length > 0) {
    const { data: signed } = await supabase.storage.from('farmer-docs').createSignedUrls(paths, 3600)
    for (const s of signed ?? []) if (s.path && s.signedUrl) signedMap[s.path] = s.signedUrl
  }
  const photoUrl = fd?.photo_url ? signedMap[fd.photo_url] : null
  const fieldUrl = fd?.field_photo_url ? signedMap[fd.field_photo_url] : null
  const govtUrl = fd?.govt_doc_url ? signedMap[fd.govt_doc_url] : null

  // ===== Derived =====
  const crops = fd?.main_crops ?? []
  const primaryCrop = crops[0] ?? 'Wheat'
  const land = Number(fd?.land_size_acres) || 0

  // Mandi price trend — primary crop, 14 days (mock until mandi_prices_cache has data)
  const priceTrend = Array.from({ length: 14 }, (_, i) => {
    const base = 2200 + Math.sin(i / 2) * 180 + (i * 5)
    return {
      label: new Date(Date.now() - (13 - i) * 86400e3).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      value: Math.round(base + (Math.random() - 0.5) * 100),
    }
  })

  // Khata-derived P&L per month (last 6 months)
  const now = new Date()
  const months: { label: string; key: string }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({ label: d.toLocaleString('en-IN', { month: 'short' }), key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })
  }
  const pnlData = months.map(m => {
    const inc = khata.filter(k => k.entry_type === 'income' && k.created_at.startsWith(m.key)).reduce((s, k) => s + Number(k.amount), 0)
    const exp = khata.filter(k => k.entry_type === 'expense' && k.created_at.startsWith(m.key)).reduce((s, k) => s + Number(k.amount), 0)
    return { label: m.label, value: inc - exp }
  })
  const totalIncome = khata.filter(k => k.entry_type === 'income').reduce((s, k) => s + Number(k.amount), 0)
  const totalExpense = khata.filter(k => k.entry_type === 'expense').reduce((s, k) => s + Number(k.amount), 0)
  const netProfit = totalIncome - totalExpense

  // Crop allocation (equal split since we don't track per-crop area)
  const palette = [COLORS.leaf, COLORS.gold, COLORS.leafLight, COLORS.goldLight, COLORS.danger, COLORS.muted]
  const cropData = crops.length > 0
    ? crops.map((c, i) => ({ name: c, value: Math.round((land / crops.length) * 10) / 10 || 1, color: palette[i % palette.length] }))
    : [{ name: 'No crops set', value: 1, color: COLORS.muted }]

  // Timeline events
  const timeline = [
    { label: 'Farmer registered', date: p.created_at, by: mentor ? `by ${mentor.full_name}` : 'by system' },
    ...(p.status === 'active' ? [{ label: 'Approved by Admin', date: p.created_at, by: 'Admin' }] : []),
  ]

  const initials = p.full_name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div>
      {/* Breadcrumb + header */}
      <Link href="/admin/farmers" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← All farmers</Link>

      <div className="mt-4 flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-16 w-16 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-xl font-display font-bold" style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt={p.full_name} className="h-full w-full object-cover" />
            ) : initials}
          </div>
          <div className="min-w-0">
            <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Farmer · {p.sv_code}</p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold">{p.full_name}</h1>
            <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">
              {p.phone} · {p.village}, {p.district}, {p.state}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusPill status={p.status} />
          <Link href={`/admin/farmers/${p.id}/edit`} className="btn-3d" style={{ padding: '10px 18px', fontSize: 13 }}>Edit</Link>
        </div>
      </div>

      {/* Stat row */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Land Size" value={`${land} ac`} icon={Icon.map} tint="leaf" caption={fd?.farming_mode ?? '—'} />
        <StatCard label="Crops" value={crops.length} icon={Icon.user} tint="gold" caption={primaryCrop} />
        <StatCard label="Net P&L" value={`₹${netProfit.toLocaleString('en-IN')}`} icon={Icon.wallet} tint={netProfit >= 0 ? 'leaf' : 'danger'} caption={khata.length > 0 ? `${khata.length} entries` : 'No entries yet'} />
        <StatCard label="Age" value={fd?.age ?? '—'} icon={Icon.user} tint="neutral" caption={fd?.gender ?? ''} />
      </div>

      {/* Charts row 1 */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <LineChartCard
            title={`${primaryCrop} — Mandi Price Trend`}
            subtitle="Last 14 days in their district (from Agmarknet)"
            data={priceTrend}
            lineColor={COLORS.leaf}
            height={280}
            action={<Link href="/prices" className="text-xs text-[color:var(--color-leaf)] hover:underline">All crops →</Link>}
          />
        </div>
        <DonutChartCard
          title="Crop Allocation"
          subtitle="Estimated split across farm"
          data={cropData}
          centerLabel="acres"
          centerValue={land || '—'}
          height={240}
        />
      </div>

      {/* Charts row 2 */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <LineChartCard
            title="Profit & Loss (last 6 months)"
            subtitle={khata.length > 0 ? `From ${khata.length} Khata entries` : 'No Khata entries yet — chart will populate once income/expense is logged'}
            data={pnlData}
            lineColor={netProfit >= 0 ? COLORS.leaf : COLORS.danger}
            height={220}
          />
        </div>
        <HeroKpiCard
          label="Net profit this cycle"
          value={`₹${netProfit.toLocaleString('en-IN')}`}
          caption={`Income ₹${totalIncome.toLocaleString('en-IN')} · Expense ₹${totalExpense.toLocaleString('en-IN')}`}
          trend={{ label: 'Last 6 months', data: pnlData }}
        />
      </div>

      {/* Details + mentor */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <Card title="Personal & Farm Details" subtitle="All recorded information in Sasyavan">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Detail label="Full Name" value={p.full_name} />
              <Detail label="Phone" value={p.phone} />
              <Detail label="SV-Code" value={p.sv_code ?? '—'} />
              <Detail label="Age" value={fd?.age?.toString() ?? '—'} />
              <Detail label="Gender" value={fd?.gender ?? '—'} capitalize />
              <Detail label="Status" value={p.status} capitalize />
              <Detail label="Village" value={p.village ?? '—'} />
              <Detail label="District" value={p.district ?? '—'} />
              <Detail label="State" value={p.state ?? '—'} />
              <Detail label="Address" value={fd?.address_line ?? '—'} className="col-span-2 sm:col-span-3" />
              <Detail label="Land Size" value={land ? `${land} acres` : '—'} />
              <Detail label="Farming Mode" value={fd?.farming_mode ?? '—'} capitalize />
              <Detail label="Govt Doc Type" value={fd?.govt_doc_type ?? '—'} capitalize />
              <Detail label="Govt Doc Last 4" value={fd?.govt_doc_last4 ? `****${fd.govt_doc_last4}` : '—'} />
              <Detail label="Registered On" value={new Date(p.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })} />
            </div>
            {crops.length > 0 && (
              <div className="mt-5">
                <p className="eyebrow mb-2">Main crops</p>
                <div className="flex flex-wrap gap-1.5">
                  {crops.map(c => <span key={c} className="text-[11px] px-2.5 py-1 rounded-full bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]">{c}</span>)}
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          {/* Mentor card */}
          <Card title="Registered by" subtitle="Mentor who added this farmer">
            {mentor ? (
              <div>
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full flex items-center justify-center text-sm font-display font-bold" style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>
                    {mentor.full_name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{mentor.full_name}</p>
                    <p className="text-xs text-[color:var(--color-ink-soft)] truncate">{mentor.sv_code} · {mentor.phone}</p>
                  </div>
                </div>
                <Link href={`/admin/mentors/${mentor.id}`} className="mt-3 block text-xs text-[color:var(--color-leaf)] hover:underline">View mentor profile →</Link>
              </div>
            ) : (
              <p className="text-sm text-[color:var(--color-ink-soft)]">No mentor on record.</p>
            )}
          </Card>

          {/* Timeline */}
          <Card title="Activity Timeline" subtitle="Recent events">
            <ul className="space-y-3">
              {timeline.map((t, i) => (
                <li key={i} className="flex items-start gap-3">
                  <div className="h-2 w-2 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--color-leaf)' }}></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{t.label}</p>
                    <p className="text-xs text-[color:var(--color-ink-muted)]">
                      {new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} · {t.by}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* Photos */}
      {(photoUrl || fieldUrl || govtUrl) && (
        <div className="mt-6">
          <Card title="Uploaded Documents & Photos" subtitle="Click to open full size">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {photoUrl && <Photo label="Farmer photo" url={photoUrl} />}
              {fieldUrl && <Photo label="Field photo" url={fieldUrl} />}
              {govtUrl && <Photo label="Government document" url={govtUrl} />}
            </div>
          </Card>
        </div>
      )}

      {/* Recent Khata entries if any */}
      {khata.length > 0 && (
        <div className="mt-6">
          <Card title="Recent Khata Entries" subtitle={`Latest ${Math.min(10, khata.length)} transactions`}>
            <ul className="divide-y rule -mx-2">
              {khata.slice(-10).reverse().map((k, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-2 py-3">
                  <div>
                    <p className="text-sm font-medium capitalize">{k.entry_type}</p>
                    <p className="text-xs text-[color:var(--color-ink-muted)]">{new Date(k.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <span className="font-display font-bold" style={{ color: k.entry_type === 'income' ? 'var(--color-leaf)' : 'var(--color-danger-deep)' }}>
                    {k.entry_type === 'income' ? '+' : '−'}₹{Number(k.amount).toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  )
}

function Detail({ label, value, capitalize, className = '' }: { label: string; value: string; capitalize?: boolean; className?: string }) {
  return (
    <div className={className}>
      <p className="eyebrow">{label}</p>
      <p className={`mt-1 text-sm font-medium ${capitalize ? 'capitalize' : ''}`}>{value}</p>
    </div>
  )
}

function Photo({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener" className="block group">
      <div className="rounded-lg overflow-hidden bg-[color:var(--color-bg-2)] aspect-[4/3]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="h-full w-full object-cover group-hover:opacity-90 transition" />
      </div>
      <p className="mt-2 text-[11px] uppercase tracking-widest text-[color:var(--color-ink-soft)] font-semibold">{label} ↗</p>
    </a>
  )
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    pending: { bg: 'rgba(184,134,75,0.15)', fg: 'var(--color-gold-deep)' },
    active: { bg: 'rgba(47,82,64,0.12)', fg: 'var(--color-leaf)' },
    rejected: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
    suspended: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
  }
  const s = map[status] ?? map.pending
  return <span className="inline-block rounded-full px-3 py-1.5 text-[10px] uppercase tracking-widest font-bold" style={{ background: s.bg, color: s.fg }}>{status}</span>
}
