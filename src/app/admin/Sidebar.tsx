'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/approvals', label: 'Approvals' },
  { href: '/admin/mentors', label: 'Mentors' },
  { href: '/admin/farmers', label: 'Farmers' },
  { href: '/admin/shramiks', label: 'Shramiks' },
]

function isActive(path: string, href: string) {
  return href === '/admin' ? path === '/admin' : path.startsWith(href)
}

export function AdminSidebar() {
  const path = usePathname()
  return (
    <aside className="w-56 shrink-0 hidden lg:block">
      <nav className="panel p-2 sticky top-6">
        {NAV.map(n => {
          const active = isActive(path, n.href)
          return (
            <Link key={n.href} href={n.href}
              className={`block px-3 py-2 rounded-md text-sm font-medium transition mb-1 last:mb-0 ${active
                ? 'bg-[color:var(--color-leaf)] text-white'
                : 'text-[color:var(--color-ink)] hover:bg-[color:var(--color-bg-2)]'}`}>
              {n.label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

export function AdminMobileNav() {
  const path = usePathname()
  return (
    <div className="overflow-x-auto -mx-4 px-4 pb-1">
      <div className="flex gap-2 w-max">
        {NAV.map(n => {
          const active = isActive(path, n.href)
          return (
            <Link key={n.href} href={n.href}
              className={`px-3 py-2 rounded-full text-xs font-semibold whitespace-nowrap border ${active
                ? 'bg-[color:var(--color-leaf)] text-white border-[color:var(--color-leaf)]'
                : 'bg-[color:var(--color-surface)] text-[color:var(--color-ink)] border-[color:var(--color-rule-strong)]'}`}>
              {n.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
