import { requireRole } from '@/lib/auth-helpers'
import Shell from '@/components/dashboard/Shell'
import { Icon } from '@/components/dashboard/cards'

const NAV = [
  { href: '/farmer-dash', label: 'Dashboard', icon: Icon.grid },
  { href: '/prices', label: 'Market Prices', icon: Icon.trending },
  { href: '/khata', label: 'Khata (P&L)', icon: Icon.book },
  { href: '/sahay', label: 'Sahay AI', icon: Icon.mic },
  { href: '/mart', label: 'Sasyavan Mart', icon: Icon.shop },
]

export default async function FarmerLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(['farmer'])
  return (
    <Shell user={{ name: me.full_name, code: me.sv_code ?? 'FARMER' }} nav={NAV}>
      {children}
    </Shell>
  )
}
