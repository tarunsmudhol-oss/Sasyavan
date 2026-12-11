'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

export type NavItem = {
  href: string
  label: string
  icon: React.ReactNode
}

type Props = {
  user: { name: string; code: string }
  nav: NavItem[]
  primaryAction?: { label: string; href: string }
  children: React.ReactNode
}

function isActive(path: string, href: string, rootHref: string) {
  return href === rootHref ? path === rootHref : path.startsWith(href)
}

export default function Shell({ user, nav, primaryAction, children }: Props) {
  const path = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const rootHref = nav[0]?.href ?? '/'

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--color-bg)' }}>
      {/* Sidebar */}
      <aside className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 z-40 w-64 bg-[color:var(--color-surface)] border-r rule transform transition-transform lg:h-screen ${menuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="px-5 py-4 border-b rule">
            <Link href={rootHref} className="flex items-center gap-2.5" onClick={() => setMenuOpen(false)}>
              <div className="h-9 w-9 rounded-lg flex items-center justify-center text-white font-display font-bold text-base"
                style={{ background: 'var(--color-leaf)' }}>स</div>
              <span className="font-display text-lg font-bold">Sasyavan</span>
            </Link>
          </div>

          {/* Primary CTA */}
          {primaryAction && (
            <div className="p-4">
              <Link href={primaryAction.href} onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-white w-full transition hover:opacity-90"
                style={{ background: 'var(--color-leaf)' }}>
                <span>{primaryAction.label}</span>
                <span className="h-6 w-6 rounded-md flex items-center justify-center text-base leading-none" style={{ background: 'rgba(255,255,255,0.18)' }}>+</span>
              </Link>
            </div>
          )}

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto px-3 py-2">
            {nav.map(n => {
              const active = isActive(path, n.href, rootHref)
              return (
                <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-1 transition ${active
                    ? 'bg-[color:var(--color-leaf-soft)] text-[color:var(--color-leaf)]'
                    : 'text-[color:var(--color-ink)] hover:bg-[color:var(--color-bg-2)]'}`}>
                  <span className="w-5 h-5 flex items-center justify-center shrink-0">{n.icon}</span>
                  <span className="truncate">{n.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <div className="p-3 border-t rule">
            <form action="/api/logout" method="post">
              <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-danger-deep)] hover:bg-[color:var(--color-bg-2)] rounded-lg transition">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                <span>Log out</span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {menuOpen && <div onClick={() => setMenuOpen(false)} className="fixed inset-0 bg-black/40 z-30 lg:hidden" />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="bg-[color:var(--color-surface)] border-b rule sticky top-0 z-20">
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 gap-4">
            <button onClick={() => setMenuOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-[color:var(--color-bg-2)]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>

            <div className="flex-1 max-w-md hidden md:block">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--color-ink-muted)]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input placeholder="Search..." className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-[color:var(--color-bg-2)] border border-transparent focus:border-[color:var(--color-leaf)] focus:outline-none" />
              </div>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button className="p-2 rounded-lg hover:bg-[color:var(--color-bg-2)] relative">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full" style={{ background: 'var(--color-danger)' }}></span>
              </button>
              <div className="flex items-center gap-2.5 pl-2 border-l rule">
                <div className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-display font-bold shrink-0"
                  style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>
                  {user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <div className="hidden sm:block min-w-0">
                  <p className="text-sm font-medium leading-tight truncate">{user.name}</p>
                  <p className="text-[11px] text-[color:var(--color-ink-muted)] leading-tight">{user.code}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
