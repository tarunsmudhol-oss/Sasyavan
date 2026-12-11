import Link from 'next/link'
import { requireRole } from '@/lib/auth-helpers'
import { createClient } from '@/lib/supabase/server'

type ModuleProps = {
  href: string
  title: string
  live?: boolean
  dot?: string
}

export default async function FarmerDashPage() {
  const me = await requireRole(['farmer'])
  const supabase = await createClient()

  const { data: details } = await supabase
    .from('farmer_details')
    .select('land_size_acres, farming_mode, main_crops, mentor_id')
    .eq('profile_id', me.id)
    .maybeSingle()

  let mentorLabel: string | null = null
  if (details?.mentor_id) {
    const { data: mentor } = await supabase
      .from('profiles').select('full_name, sv_code').eq('id', details.mentor_id).maybeSingle()
    mentorLabel = mentor ? `${mentor.full_name} · ${mentor.sv_code}` : null
  }

  return (
    <div className="min-h-screen">
      <header className="border-b rule bg-[color:var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-baseline gap-2">
            <Link href="/farmer-dash" className="font-display text-lg sm:text-xl font-bold">Sasyavan</Link>
            <span className="text-xs text-[color:var(--color-ink-soft)] hidden sm:inline">· {me.sv_code}</span>
          </div>
          <form action="/api/logout" method="post">
            <button className="btn-3d-ghost" style={{ padding: '8px 16px', fontSize: 13 }}>Logout</button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Namaste</p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold">{me.full_name}</h1>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
          {me.village} · {me.district} · {me.state}
          {details?.land_size_acres ? ` · ${details.land_size_acres} acres` : ''}
          {details?.farming_mode ? ` · ${details.farming_mode}` : ''}
        </p>
        {mentorLabel && (
          <p className="mt-1 text-xs text-[color:var(--color-ink-muted)]">Mentor: {mentorLabel}</p>
        )}

        {/* Core modules — live */}
        <section className="mt-10">
          <h2 className="eyebrow mb-4" style={{ color: 'var(--color-leaf)' }}>Daily tools</h2>
          <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
            <ModuleButton href="/prices" title="Market Prices" live />
            <ModuleButton href="/khata" title="Khata" live />
            <ModuleButton href="/sahay" title="Sahay AI" live />
            <ModuleButton href="/mart" title="Sasyavan Mart" live />
          </div>
        </section>

        {/* Support & network */}
        <section className="mt-8">
          <h2 className="eyebrow mb-4" style={{ color: 'var(--color-leaf)' }}>Support &amp; network</h2>
          <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
            <ModuleButton href="/krishisumriddi" title="Krishisumriddi" />
            <ModuleButton href="/krishisetu" title="Krishisetu" />
            <ModuleButton href="/advisory" title="Advisory Hub" />
            <ModuleButton href="/social" title="Farmer Social" />
          </div>
        </section>

        {/* Profile */}
        <section className="mt-10 panel p-5 sm:p-6">
          <h2 className="eyebrow">Your farm profile</h2>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <ProfileCell label="Land" value={details?.land_size_acres ? `${details.land_size_acres} acres` : '—'} />
            <ProfileCell label="Mode" value={details?.farming_mode ?? '—'} />
            <ProfileCell label="Crops" value={(details?.main_crops ?? []).join(', ') || '—'} />
            <ProfileCell label="Village" value={me.village ?? '—'} />
          </div>
        </section>
      </main>
    </div>
  )
}

function ModuleButton({ href, title, live }: ModuleProps) {
  return (
    <Link
      href={href}
      className={`group relative flex items-center justify-center text-center p-5 sm:p-6 rounded-xl font-display font-semibold text-base sm:text-lg leading-tight transition-all
        ${live
          ? 'bg-[color:var(--color-leaf)] text-white border border-[color:var(--color-leaf)] hover:bg-[color:var(--color-leaf-hover)] hover:-translate-y-0.5'
          : 'bg-[color:var(--color-surface)] text-[color:var(--color-ink)] border border-[color:var(--color-rule-strong)] hover:border-[color:var(--color-leaf)] hover:text-[color:var(--color-leaf)] hover:-translate-y-0.5'
        }`}
      style={{
        boxShadow: live
          ? '0 1px 2px rgba(26,29,27,0.08), 0 3px 8px rgba(47,82,64,0.18), inset 0 1px 0 rgba(255,255,255,0.12)'
          : '0 1px 2px rgba(26,29,27,0.04), 0 2px 6px rgba(26,29,27,0.04)',
      }}
    >
      {title}
      {!live && (
        <span className="absolute top-2 right-2 text-[9px] px-1.5 py-0.5 rounded bg-[color:var(--color-bg-2)] text-[color:var(--color-ink-muted)] uppercase tracking-wider font-semibold">
          Soon
        </span>
      )}
    </Link>
  )
}

function ProfileCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="eyebrow">{label}</p>
      <p className="mt-1 font-medium truncate">{value}</p>
    </div>
  )
}
