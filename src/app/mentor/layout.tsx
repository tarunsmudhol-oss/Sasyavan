import { requireRole } from '@/lib/auth-helpers'
import Shell from '@/components/dashboard/Shell'
import { Icon } from '@/components/dashboard/cards'

const NAV = [
  { href: '/mentor', label: 'Dashboard', icon: Icon.grid },
  { href: '/mentor/add-farmer', label: 'Add Farmer', icon: Icon.plus },
  { href: '/mentor/add-worker', label: 'Add Shramik', icon: Icon.plus },
  { href: '/prices', label: 'Market Prices', icon: Icon.trending },
]

export default async function MentorLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(['mentor'])
  return (
    <Shell
      user={{ name: me.full_name, code: me.sv_code ?? 'MENTOR' }}
      nav={NAV}
      primaryAction={{ label: 'Register farmer', href: '/mentor/add-farmer' }}
    >
      {children}
    </Shell>
  )
}
