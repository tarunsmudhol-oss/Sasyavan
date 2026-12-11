import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="border-b rule">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tracking-tight">Sasyavan</span>
            <span className="text-sm text-[color:var(--color-ink-soft)]">सस्यवान्</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">
              Login
            </Link>
            <Link href="/register" className="btn-3d">Register</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <p className="eyebrow mb-6" style={{ color: 'var(--color-leaf)' }}>
          Digital Gram Panchayat for Agriculture
        </p>
        <h1 className="font-display text-6xl font-bold leading-[1.05] tracking-tight max-w-3xl">
          One identity. Every market.<br />
          <span className="italic text-[color:var(--color-leaf)]">Every scheme.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[color:var(--color-ink-soft)]">
          Sasyavan gives every farmer a verified identity, real-time mandi prices,
          a simple P&amp;L book, and an AI advisor &mdash; owned and operated at the
          Gram Panchayat level.
        </p>
        <div className="mt-10 flex gap-4 flex-wrap">
          <Link href="/register" className="btn-3d">Start &mdash; it&rsquo;s free</Link>
          <Link href="/prices" className="btn-3d-ghost">See today&rsquo;s mandi prices</Link>
        </div>

        <section className="mt-16 grid grid-cols-2 gap-6 md:grid-cols-4">
          <div className="stat">
            <p className="eyebrow">Mandi · Wheat · Vadodara</p>
            <p className="mt-3 font-display text-3xl font-bold text-[color:var(--color-gold)]">₹3,294</p>
            <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">per quintal · ▼ 1.19%</p>
          </div>
          <div className="stat">
            <p className="eyebrow">Active farmers</p>
            <p className="mt-3 font-display text-3xl font-bold text-[color:var(--color-gold)]">1,247</p>
            <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">across 12 Panchayats</p>
          </div>
          <div className="stat">
            <p className="eyebrow">Season GMV</p>
            <p className="mt-3 font-display text-3xl font-bold text-[color:var(--color-gold)]">₹41.2L</p>
            <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">via Sasyavan Mart</p>
          </div>
          <div className="stat">
            <p className="eyebrow">Mentor consults</p>
            <p className="mt-3 font-display text-3xl font-bold text-[color:var(--color-gold)]">328</p>
            <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">this month</p>
          </div>
        </section>

        <section className="mt-24 border-t rule pt-12">
          <blockquote className="max-w-3xl font-display text-2xl font-medium leading-relaxed">
            &ldquo;Software is commodity. Panchayat relationships are not. Sasyavan is
            infrastructure for the fertile village &mdash; <span className="italic text-[color:var(--color-leaf)]">sasyavan</span>,
            in Sanskrit, the one rich in crops.&rdquo;
          </blockquote>
        </section>
      </main>

      <footer className="border-t rule mt-24 py-8">
        <div className="mx-auto max-w-6xl px-6 text-sm text-[color:var(--color-ink-soft)]">
          Sasyavan · सस्यवान् · Digital Gram Panchayat for Agriculture
        </div>
      </footer>
    </div>
  )
}
