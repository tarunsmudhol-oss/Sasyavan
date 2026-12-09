import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: farmer } = await supabase
    .from('farmers')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (!farmer) redirect('/register')

  return (
    <div className="min-h-screen">
      <header className="border-b rule">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-2">
            <Link href="/dashboard" className="font-display text-xl font-bold">Sasyavan</Link>
            <span className="text-xs text-[color:var(--color-ink-soft)]">{farmer.sv_code}</span>
          </div>
          <form action="/api/logout" method="post">
            <button className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">Logout</button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Namaste</p>
        <h1 className="font-display text-4xl font-bold">{farmer.full_name}</h1>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
          {farmer.village} · {farmer.district} · {farmer.state}
          {farmer.land_size_acres ? ` · ${farmer.land_size_acres} acres` : ''}
          {' · '}{farmer.farming_mode}
        </p>

        <section className="mt-10 border-t border-b rule py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <Stat label="Today's wheat rate" value="₹3,294" sub="per quintal · Vadodara" />
          <Stat label="This month P&L" value="—" sub="Add entries to see" />
          <Stat label="Active listings" value="0" sub="in Sasyavan Mart" />
          <Stat label="Last advisor chat" value="—" sub="Ask Sahay anything" />
        </section>

        <section className="mt-12">
          <h2 className="eyebrow mb-4">Your modules</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Tile href="/prices" title="Market Prices" sub="Live mandi rates" />
            <Tile href="/khata" title="Khata" sub="Income &amp; expenses" />
            <Tile href="/sahay" title="Sahay" sub="AI advisor" />
            <Tile href="/mart" title="Sasyavan Mart" sub="Sell your produce" />
          </div>
        </section>
      </main>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold text-[color:var(--color-gold-deep)]">{value}</p>
      <p className="mt-1 text-xs text-[color:var(--color-ink-soft)]">{sub}</p>
    </div>
  )
}

function Tile({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <Link href={href} className="card p-5 block hover:border-[color:var(--color-leaf)] transition-colors">
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]" dangerouslySetInnerHTML={{ __html: sub }} />
    </Link>
  )
}