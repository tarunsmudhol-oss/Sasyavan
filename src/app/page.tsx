import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Header */}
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
            <Link href="/register" className="btn-primary">Register</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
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
          a simple P&L book, and an AI advisor &mdash; owned and operated at the
          Gram Panchayat level.
        </p>
        <div className="mt-8 flex gap-3">
          <Link href="/register" className="btn-primary">Start &mdash; it&rsquo;s free</Link>
          <Link href="/prices" className="btn-ghost">See today&rsquo;s mandi prices</Link>
        </div>

        {/* Live stat strip */}
        <section className="mt-16 grid grid-cols-2 gap-6 md:grid-cols-4 border-t border-b rule py-8">
          <Stat label="Mandi rate · Wheat · Vadodara" value="₹3,294" sub="per quintal · ▼ 1.19%" />
          <Stat label="Active farmers" value="1,247" sub="across 12 Panchayats" />
          <Stat label="This season's GMV" value="₹41.2L" sub="via Sasyavan Mart" />
          <Stat label="Mentor consultations" value="328" sub="this month" />
        </section>

        {/* Modules */}
        <section className="mt-20">
          <h2 className="font-display text-3xl font-bold">What Sasyavan does</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <Module
              num="01"
              title="Real mandi prices"
              body="Live rates from 3,000+ mandis via data.gov.in. Filter by state, district, crop. Export CSV for your records."
            />
            <Module
              num="02"
              title="Khata &mdash; your P&L"
              body="Every income and expense in one book. Monthly totals, cost breakdown, ready to attach to a KCC loan application."
            />
            <Module
              num="03"
              title="Sahay &mdash; the advisor"
              body="Ask about pests, fertilizer, timing &mdash; in Hindi, English, or your language. Answers that are specific, not generic."
            />
            <Module
              num="04"
              title="Sasyavan Mart"
              body="List your produce directly. City buyers see the farmer's name and harvest date. Escrow protects every transaction."
            />
            <Module
              num="05"
              title="Mentor network"
              body="A verified Senior Mentor and 3 Junior Mentors per Panchayat. Credentialed through ATMA, KVK, and SAU partnerships."
            />
            <Module
              num="06"
              title="Land sharing"
              body="Underused land finds a cultivator. Digitally recorded, Panchayat-witnessed, legal where the Model Land Leasing Act applies."
            />
          </div>
        </section>

        {/* Thesis quote */}
        <section className="mt-24 border-t rule pt-12">
          <blockquote className="max-w-3xl font-display text-2xl font-medium leading-relaxed">
            &ldquo;Software is commodity. Panchayat relationships are not. Sasyavan is
            infrastructure for the fertile village &mdash; <span className="italic text-[color:var(--color-leaf)]">sasyavan</span>,
            in Sanskrit, the one rich in crops.&rdquo;
          </blockquote>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t rule mt-24 py-8">
        <div className="mx-auto max-w-6xl px-6 flex items-center justify-between text-sm text-[color:var(--color-ink-soft)]">
          <span>Sasyavan · सस्यवान् · Digital Gram Panchayat for Agriculture</span>
          <span>© 2026</span>
        </div>
      </footer>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold text-[color:var(--color-gold-deep)]">{value}</p>
      <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">{sub}</p>
    </div>
  )
}

function Module({ num, title, body }: { num: string; title: string; body: string }) {
  return (
    <div className="card p-6">
      <p className="font-display text-xs font-bold text-[color:var(--color-gold-deep)]">{num}</p>
      <h3 className="mt-2 font-display text-xl font-bold" dangerouslySetInnerHTML={{ __html: title }} />
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--color-ink-soft)]" dangerouslySetInnerHTML={{ __html: body }} />
    </div>
  )
}