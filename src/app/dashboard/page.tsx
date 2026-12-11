import { redirect } from 'next/navigation'
import { getCurrentProfile, dashboardRouteFor } from '@/lib/auth-helpers'

/**
 * This is the universal post-login landing. It reads the current profile
 * and bounces the user to the right dashboard for their role + status.
 */
export default async function DashboardRouter() {
  const profile = await getCurrentProfile()

  if (!profile) redirect('/login')
  if (profile.status === 'pending') redirect('/pending')
  if (profile.status === 'rejected') redirect('/rejected')
  if (profile.status === 'suspended') redirect('/suspended')

  redirect(dashboardRouteFor(profile.role))
}
