'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'

type Row = {
  state: string
  district: string
  market: string
  commodity: string
  variety: string
  arrival_date: string
  min_price: number
  max_price: number
  modal_price: number
}

const STATES = [
  'Gujarat', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Uttar Pradesh',
  'Punjab', 'Haryana', 'Madhya Pradesh', 'Rajasthan', 'Andhra Pradesh',
  'Telangana', 'Kerala', 'West Bengal', 'Bihar', 'Odisha',
]

const COMMODITIES = [
  'Wheat', 'Rice', 'Paddy(Dhan)(Common)', 'Maize', 'Cotton',
  'Soybean', 'Bajra', 'Jowar', 'Ragi', 'Onion', 'Potato', 'Tomato',
  'Groundnut', 'Mustard', 'Sugarcane',
]

export default function PricesPage() {
  const [state, setState] = useState('Gujarat')
  const [district, setDistrict] = useState('')
  const [commodity, setCommodity] = useState('Wheat')
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)
  const [lastFetched, setLastFetched] = useState<Date | null>(null)

  const fetchPrices = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (state) params.set('state', state)
      if (district) params.set('district', district)
      if (commodity) params.set('commodity', commodity)
      params.set('limit', '100')

      const res = await fetch(`/api/agmarknet?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to fetch prices')
        setRows([])
      } else {
        setRows(data.rows)
        setLastFetched(new Date())
        if (data.rows.length === 0) {
          toast.info('No entries for that filter today. Try widening it.')
        }
      }
    } catch {
      toast.error('Network error')
    } finally {
      setLoading(false)
    }
  }, [state, district, commodity])

  useEffect(() => {
    fetchPrices()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function exportCsv() {
    if (rows.length === 0) return
    const header = ['State', 'District', 'Market', 'Commodity', 'Variety', 'Date', 'Min', 'Max', 'Modal']
    const lines = [
      header.join(','),
      ...rows.map((r) => [
        r.state, r.district, r.market, r.commodity, r.variety,
        r.arrival_date, r.min_price, r.max_price, r.modal_price,
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sasyavan-prices-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const stats = computeStats(rows)

  return (
    <div className="min-h-screen">
      <header className="border-b rule">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">
            ← Dashboard
          </Link>
          <Link href="/" className="font-display text-lg font-bold">Sasyavan</Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Live Agmarknet · data.gov.in</p>
        <h1 className="mt-2 font-display text-5xl font-bold">Market Prices</h1>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
          Real mandi rates from 3,000+ markets across India.
          {lastFetched && <> Last fetched {lastFetched.toLocaleTimeString()}.</>}
        </p>

        <div className="panel mt-8 p-5">
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="eyebrow">State</label>
              <select value={state} onChange={(e) => setState(e.target.value)} className="field mt-2">
                <option value="">All states</option>
                {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="eyebrow">District</label>
              <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Vadodara" className="field mt-2" />
            </div>
            <div>
              <label className="eyebrow">Commodity</label>
              <select value={commodity} onChange={(e) => setCommodity(e.target.value)} className="field mt-2">
                <option value="">All crops</option>
                {COMMODITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button onClick={fetchPrices} disabled={loading} className="btn-3d flex-1" style={{ padding: '12px 20px', fontSize: 14 }}>
                {loading ? 'Fetching…' : 'Apply'}
              </button>
              <button onClick={exportCsv} disabled={rows.length === 0} className="btn-3d-ghost" style={{ padding: '12px 18px', fontSize: 14 }}>
                CSV
              </button>
            </div>
          </div>
        </div>

        {rows.length > 0 && (
          <section className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="stat">
              <p className="eyebrow">Entries</p>
              <p className="mt-2 font-display text-2xl font-bold text-[color:var(--color-gold)]">{rows.length}</p>
              <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">{new Set(rows.map(r => r.market)).size} markets</p>
            </div>
            <div className="stat">
              <p className="eyebrow">Lowest modal</p>
              <p className="mt-2 font-display text-2xl font-bold text-[color:var(--color-gold)]">₹{stats.min}</p>
            </div>
            <div className="stat">
              <p className="eyebrow">Average modal</p>
              <p className="mt-2 font-display text-2xl font-bold text-[color:var(--color-gold)]">₹{stats.avg}</p>
            </div>
            <div className="stat">
              <p className="eyebrow">Highest modal</p>
              <p className="mt-2 font-display text-2xl font-bold text-[color:var(--color-gold)]">₹{stats.max}</p>
            </div>
          </section>
        )}

        <div className="mt-8">
          {loading && <p className="text-sm text-[color:var(--color-ink-soft)]">Loading mandi data…</p>}
          {!loading && rows.length === 0 && (
            <div className="panel p-10 text-center text-sm text-[color:var(--color-ink-soft)]">
              No entries for this filter. Widen it, or try another state/crop.
            </div>
          )}
          {!loading && rows.length > 0 && (
            <div className="panel overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b rule">
                  <tr className="text-left">
                    <Th>Market / District</Th>
                    <Th>Commodity</Th>
                    <Th className="text-right">Range</Th>
                    <Th className="text-right">Modal</Th>
                    <Th className="text-right">Date</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-b rule last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium">{r.market}</div>
                        <div className="text-xs text-[color:var(--color-ink-soft)]">{r.district}, {r.state}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{r.commodity}</div>
                        {r.variety && r.variety !== 'Other' && (
                          <div className="text-xs text-[color:var(--color-ink-soft)]">{r.variety}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-[color:var(--color-ink-soft)]">
                        ₹{r.min_price} – ₹{r.max_price}
                      </td>
                      <td className="px-4 py-3 text-right font-display text-lg font-bold text-[color:var(--color-gold)]">
                        ₹{r.modal_price}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-[color:var(--color-ink-soft)]">
                        {r.arrival_date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-6 text-xs text-[color:var(--color-ink-muted)]">
          Source: <a href="https://data.gov.in" className="underline">data.gov.in</a> · Agmarknet · prices in ₹ per quintal unless noted
        </p>
      </main>
    </div>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-4 py-3 eyebrow font-semibold ${className ?? ''}`}>{children}</th>
}

function computeStats(rows: Row[]) {
  if (rows.length === 0) return { min: 0, max: 0, avg: 0 }
  const modals = rows.map((r) => r.modal_price).filter((v) => v > 0)
  if (modals.length === 0) return { min: 0, max: 0, avg: 0 }
  const min = Math.min(...modals)
  const max = Math.max(...modals)
  const avg = Math.round(modals.reduce((s, v) => s + v, 0) / modals.length)
  return { min, max, avg }
}
