import { requireRole } from '@/lib/auth-helpers'
import { createClient } from '@/lib/supabase/server'

export default async function WorkerDashPage() {
  const me = await requireRole(['worker'])
  const supabase = await createClient()

  const { data: details } = await supabase
    .from('worker_details')
    .select('skills, experience_years, is_mukadam, crew_size, mentor_id')
    .eq('profile_id', me.id)
    .maybeSingle()

  return (
    <div className="min-h-screen">
      <header className="border-b rule">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-xl font-bold">Sasyavan · Shramik</span>
            <span className="text-xs text-[color:var(--color-ink-soft)]">{me.sv_code}</span>
          </div>
          <form action="/api/logout" method="post">
            <button className="btn-3d-ghost text-sm px-4 py-2" style={{ fontSize: 13 }}>Logout</button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Namaste</p>
        <h1 className="mt-2 font-display text-5xl font-bold">{me.full_name}</h1>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
          {me.village} · {me.district} · {me.state}
        </p>

        <section className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="panel p-6">
            <p className="eyebrow">Skills</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {details?.skills?.map((s: string) => (
                <span key={s} className="chip chip-active">{s}</span>
              ))}
              {(!details?.skills || details.skills.length === 0) && (
                <p className="text-sm text-[color:var(--color-ink-soft)]">No skills on file.</p>
              )}
            </div>
            <p className="mt-4 text-xs text-[color:var(--color-ink-soft)]">
              Experience: {details?.experience_years ?? 0} years
            </p>
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Crew leader status</p>
            <p className="mt-3 font-display text-2xl font-bold text-[color:var(--color-gold)]">
              {details?.is_mukadam ? `Mukadam of ${details.crew_size}` : 'Individual worker'}
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
