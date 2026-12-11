import { getCurrentProfile } from '@/lib/auth-helpers'
import { redirect } from 'next/navigation'

export default async function SuspendedPage() {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login')
  if (profile.status === 'active') redirect('/dashboard')

  return (
    <div className="min-h-screen py-16">
      <div className="mx-auto max-w-lg px-6 text-center">
        <p className="eyebrow" style={{ color: 'var(--color-danger)' }}>Account suspended</p>
        <h1 className="mt-2 font-display text-5xl font-bold">This account is suspended</h1>
        <p className="mt-4 text-sm text-[color:var(--color-ink-soft)]">
          Contact the Sasyavan Admin team to restore access.
        </p>
        <form action="/api/logout" method="post" className="mt-8">
          <button className="btn-3d-ghost text-sm" style={{ fontSize: 13, padding: '10px 20px' }}>Logout</button>
        </form>
      </div>
    </div>
  )
}
