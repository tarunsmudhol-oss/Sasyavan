import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export type Role = 'admin' | 'mentor' | 'farmer' | 'worker'
export type Status = 'pending' | 'active' | 'rejected' | 'suspended'

export type Profile = {
  id: string
  role: Role
  status: Status
  sv_code: string | null
  full_name: string
  phone: string
  state: string | null
  district: string | null
  village: string | null
  created_by: string | null
  approved_by: string | null
  approved_at: string | null
  reject_reason: string | null
  created_at: string
}

/**
 * Get the current session's profile, or null if not logged in or no profile yet.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  return (data as Profile) ?? null
}

/**
 * Require an active profile of one of the allowed roles.
 * Redirects if not logged in, no profile, wrong role, or wrong status.
 */
export async function requireRole(allowed: Role[]): Promise<Profile> {
  const profile = await getCurrentProfile()

  if (!profile) redirect('/login')

  if (profile.status === 'pending') redirect('/pending')
  if (profile.status === 'rejected') redirect('/rejected')
  if (profile.status === 'suspended') redirect('/suspended')

  if (!allowed.includes(profile.role)) redirect('/dashboard')

  return profile
}

/**
 * Role-based dashboard route for redirecting after login.
 */
export function dashboardRouteFor(role: Role): string {
  switch (role) {
    case 'admin': return '/admin'
    case 'mentor': return '/mentor'
    case 'farmer': return '/farmer-dash'
    case 'worker': return '/worker-dash'
  }
}
