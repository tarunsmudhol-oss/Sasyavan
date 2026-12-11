import Link from 'next/link'
import { requireRole } from '@/lib/auth-helpers'
import { AdminSidebar, AdminMobileNav } from './Sidebar'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireRole(['admin'])

  return (
    <div className="min-h-screen">
      <header className="border-b rule bg-[color:var(--color-surface)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-baseline gap-2">
            <Link href="/admin" className="font-display text-lg sm:text-xl font-bold">Sasyavan</Link>
            <span className="text-xs text-[color:var(--color-ink-soft)] hidden sm:inline">· Admin · {me.sv_code}</span>
          </div>
          <form action="/api/logout" method="post">
            <button className="btn-3d-ghost" style={{ padding: '8px 16px', fontSize: 13 }}>Logout</button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 lg:hidden">
        <AdminMobileNav />
      </div>
      <div className="mx-auto max-w-7xl flex gap-6 px-4 sm:px-6 py-6">
        <AdminSidebar />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
