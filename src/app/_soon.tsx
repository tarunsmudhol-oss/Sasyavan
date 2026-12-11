import Link from 'next/link'

export default function ComingSoon({ title, tagline, back = '/dashboard', features }: {
  title: string
  tagline: string
  back?: string
  features: string[]
}) {
  return (
    <div className="min-h-screen py-10">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <Link href={back} className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← Dashboard</Link>
        <p className="mt-6 eyebrow" style={{ color: 'var(--color-gold)' }}>Coming soon</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold">{title}</h1>
        <p className="mt-3 text-base sm:text-lg text-[color:var(--color-ink-soft)]">{tagline}</p>

        <div className="panel mt-8 p-6">
          <h2 className="eyebrow mb-4">What&rsquo;s shipping in this module</h2>
          <ul className="space-y-3">
            {features.map((f, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="mt-1 h-2 w-2 rounded-full bg-[color:var(--color-leaf)] shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-6 text-xs text-[color:var(--color-ink-muted)]">
          Live modules: Market Prices, Khata, Sahay, Mart.
        </p>
      </div>
    </div>
  )
}
