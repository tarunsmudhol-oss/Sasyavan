import { getCurrentProfile } from '@/lib/auth-helpers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function PendingPage() {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login')
  if (profile.status === 'active') redirect('/dashboard')

  return (
    <div className="min-h-screen py-16">
      <div className="mx-auto max-w-lg px-6 text-center">
        <p className="eyebrow" style={{ color: 'var(--color-gold)' }}>Application pending</p>
        <h1 className="mt-2 font-display text-5xl font-bold">Waiting for Admin review</h1>
        <p className="mt-4 text-[color:var(--color-ink-soft)]">
          Hi {profile.full_name.split(' ')[0]} &mdash; your {profile.role} application is under review.
        </p>
        <div className="panel mt-8 p-6 text-left space-y-3">
          <Row label="Your code" value={profile.sv_code ?? '—'} mono />
          <Row label="Role" value={profile.role} />
          <Row label="Phone" value={profile.phone} />
        </div>
        <p className="mt-6 text-xs text-[color:var(--color-ink-muted)]">
          Admins usually decide within 24 hours. Older requests escalate automatically.
        </p>
        <div className="mt-8 flex flex-col gap-3 items-center">
          <form action="/api/logout" method="post">
            <button className="btn-3d-ghost text-sm" style={{ fontSize: 13, padding: '10px 20px' }}>Logout</button>
          </form>
          <Link href="/" className="text-xs text-[color:var(--color-ink-soft)] underline">Back to home</Link>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-[color:var(--color-ink-soft)]">{label}</span>
      <span className={`font-medium capitalize ${mono ? 'font-display font-bold text-[color:var(--color-gold)]' : ''}`}>{value}</span>
    </div>
  )
}
