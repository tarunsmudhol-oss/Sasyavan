import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight">Sasyavan</span>
            <span className="text-sm text-stone-500">सस्यवान्</span>
          </div>
          <nav className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-stone-600 hover:text-stone-900">
              Login
            </Link>
            <Link href="/register">
              <Button size="sm">Register as farmer</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-3xl">
          <p className="mb-4 text-sm font-medium uppercase tracking-wide text-emerald-700">
            Digital Gram Panchayat for Agriculture
          </p>
          <h1 className="mb-6 text-5xl font-bold tracking-tight text-stone-900">
            One identity. Every market. Every scheme.
          </h1>
          <p className="mb-8 text-lg text-stone-600">
            Sasyavan gives every farmer a verified identity, real-time mandi
            prices, a simple P&L book, and an AI advisor — all in one place,
            owned by the village Panchayat.
          </p>
          <div className="flex gap-3">
            <Link href="/register">
              <Button size="lg">Start — it&apos;s free</Button>
            </Link>
            <Link href="/prices">
              <Button size="lg" variant="outline">
                See today&apos;s mandi prices
              </Button>
            </Link>
          </div>
        </div>

        <section className="mt-20 grid gap-6 md:grid-cols-3">
          <FeatureCard
            title="Real mandi prices"
            body="Live rates from 3,000+ mandis via data.gov.in. Filter by state, district, crop."
          />
          <FeatureCard
            title="Khata — your P&L"
            body="Track every income and expense. Monthly totals, export to CSV, ready for a KCC loan application."
          />
          <FeatureCard
            title="Sahay — AI advisor"
            body="Ask about pests, fertilizer, timing — in Hindi, English, or your language. Answers in seconds."
          />
        </section>
      </main>

      <footer className="border-t bg-white py-6">
        <div className="mx-auto max-w-6xl px-6 text-sm text-stone-500">
          Sasyavan · सस्यवान् · Digital Gram Panchayat for Agriculture
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border bg-white p-6">
      <h3 className="mb-2 font-semibold text-stone-900">{title}</h3>
      <p className="text-sm text-stone-600">{body}</p>
    </div>
  )
}