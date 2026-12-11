import { getCurrentProfile } from '@/lib/auth-helpers'
import { redirect } from 'next/navigation'

export default async function RejectedPage() {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login')
  if (profile.status === 'active') redirect('/dashboard')

  return (
    <div className="min-h-screen py-16">
      <div className="mx-auto max-w-lg px-6 text-center">
        <p className="eyebrow" style={{ color: 'var(--color-danger)' }}>Application not approved</p>
        <h1 className="mt-2 font-display text-5xl font-bold">We couldn&rsquo;t approve this request</h1>
        {profile.reject_reason && (
          <div className="panel mt-8 p-6 text-left">
            <p className="eyebrow mb-2">Reason from Admin</p>
            <p className="text-sm">{profile.reject_reason}</p>
          </div>
        )}
        <form action="/api/logout" method="post" className="mt-8">
          <button className="btn-3d-ghost text-sm" style={{ fontSize: 13, padding: '10px 20px' }}>Logout</button>
        </form>
      </div>
    </div>
  )
}
