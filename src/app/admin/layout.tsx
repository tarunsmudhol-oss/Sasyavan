import { requireRole } from '@/lib/auth-helpers'
import Shell from '@/components/dashboard/Shell'
import { Icon } from '@/components/dashboard/cards'

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: Icon.grid },
  { href: '/admin/approvals', label: 'Approvals', icon: Icon.check },
  { href: '/admin/mentors', label: 'Mentors', icon: Icon.users },
  { href: '/admin/farmers', label: 'Farmers', icon: Icon.user },
  { href: '/admin/shramiks', label: 'Shramiks', icon: Icon.tool },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(['admin'])
  return (
    <Shell user={{ name: me.full_name, code: me.sv_code ?? 'ADMIN' }} nav={NAV}>
      {children}
    </Shell>
  )
}
