import Link from 'next/link'

export default function Page() {
  return (
    <div className="min-h-screen py-12">
      <div className="mx-auto max-w-6xl px-6">
        <Link href="/dashboard" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← Dashboard</Link>
        <p className="eyebrow mt-6" style={{ color: 'var(--color-leaf)' }}>Live mandi data</p>
        <h1 className="mt-2 font-display text-4xl font-bold">Market Prices</h1>
        <p className="mt-4 text-[color:var(--color-ink-soft)]">Coming this week — live Agmarknet feed, filterable by state, district, and crop.</p>
      </div>
    </div>
  )
}