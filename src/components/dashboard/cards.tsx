'use client'

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line, Area, AreaChart,
  CartesianGrid,
} from 'recharts'
import Link from 'next/link'

/* =================== STAT CARD =================== */

type StatCardProps = {
  label: string
  value: string | number
  icon?: React.ReactNode
  href?: string
  tint?: 'leaf' | 'gold' | 'danger' | 'neutral'
  caption?: string
}

export function StatCard({ label, value, icon, href, tint = 'leaf', caption }: StatCardProps) {
  const tints: Record<string, { bg: string; fg: string }> = {
    leaf: { bg: 'var(--color-leaf-soft)', fg: 'var(--color-leaf)' },
    gold: { bg: 'rgba(184,134,75,0.15)', fg: 'var(--color-gold-deep)' },
    danger: { bg: 'var(--color-danger-soft)', fg: 'var(--color-danger-deep)' },
    neutral: { bg: 'var(--color-bg-2)', fg: 'var(--color-ink)' },
  }
  const t = tints[tint]
  const content = (
    <div className="panel p-5 flex items-center gap-4 transition hover:-translate-y-0.5">
      {icon && (
        <div className="h-12 w-12 rounded-full flex items-center justify-center shrink-0" style={{ background: t.bg, color: t.fg }}>
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-display text-2xl sm:text-3xl font-bold leading-none">{value}</p>
        <p className="mt-1 text-xs text-[color:var(--color-ink-soft)] uppercase tracking-wider font-semibold">{label}</p>
        {caption && <p className="mt-0.5 text-[11px] text-[color:var(--color-ink-muted)]">{caption}</p>}
      </div>
    </div>
  )
  return href ? <Link href={href} className="block">{content}</Link> : content
}

/* =================== CARD CONTAINER =================== */

type CardProps = { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }
export function Card({ title, subtitle, action, children, className = '' }: CardProps) {
  return (
    <div className={`panel p-5 sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          {subtitle && <p className="text-xs text-[color:var(--color-ink-soft)] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </div>
  )
}

/* =================== BAR CHART =================== */

type BarPoint = Record<string, string | number>
export function BarChartCard({ title, subtitle, data, bars, height = 260 }: {
  title: string; subtitle?: string
  data: BarPoint[]
  bars: { key: string; color: string; label: string }[]
  height?: number
}) {
  return (
    <Card title={title} subtitle={subtitle}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} barGap={6}>
          <CartesianGrid vertical={false} stroke="var(--color-rule-strong)" strokeDasharray="3 3" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} />
          <Tooltip cursor={{ fill: 'var(--color-bg-2)' }}
            contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-rule-strong)', borderRadius: 8, fontSize: 12 }} />
          {bars.map(b => (
            <Bar key={b.key} dataKey={b.key} name={b.label} fill={b.color} radius={[6, 6, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <div className="flex items-center gap-4 mt-3 text-xs">
        {bars.map(b => (
          <span key={b.key} className="flex items-center gap-1.5 text-[color:var(--color-ink-soft)]">
            <span className="h-2 w-2 rounded-full" style={{ background: b.color }}></span>{b.label}
          </span>
        ))}
      </div>
    </Card>
  )
}

/* =================== DONUT CHART =================== */

export function DonutChartCard({ title, subtitle, data, centerLabel, centerValue, height = 240 }: {
  title: string; subtitle?: string
  data: { name: string; value: number; color: string }[]
  centerLabel?: string; centerValue?: string | number
  height?: number
}) {
  const total = data.reduce((s, d) => s + d.value, 0)
  return (
    <Card title={title} subtitle={subtitle}>
      <div className="relative">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={62} outerRadius={92} stroke="none" paddingAngle={2}>
              {data.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
            <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-rule-strong)', borderRadius: 8, fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ height }}>
          <div className="text-center">
            <p className="font-display text-2xl font-bold leading-none">{centerValue ?? total}</p>
            {centerLabel && <p className="text-[10px] uppercase tracking-widest text-[color:var(--color-ink-muted)] mt-1">{centerLabel}</p>}
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        {data.map(d => (
          <div key={d.name} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-[color:var(--color-ink-soft)]">
              <span className="h-2 w-2 rounded-full" style={{ background: d.color }}></span>{d.name}
            </span>
            <span className="font-medium">{d.value}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

/* =================== LINE CHART =================== */

export function LineChartCard({ title, subtitle, data, lineKey, lineColor, height = 220, action }: {
  title: string; subtitle?: string
  data: { label: string; value: number }[]
  lineKey?: string; lineColor?: string
  height?: number
  action?: React.ReactNode
}) {
  const key = lineKey ?? 'value'
  const color = lineColor ?? 'var(--color-leaf)'
  return (
    <Card title={title} subtitle={subtitle} action={action}>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data}>
          <CartesianGrid vertical={false} stroke="var(--color-rule-strong)" strokeDasharray="3 3" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-rule-strong)', borderRadius: 8, fontSize: 12 }} />
          <Line type="monotone" dataKey={key} stroke={color} strokeWidth={2.5} dot={{ fill: color, r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  )
}

/* =================== HERO KPI (gradient) =================== */

export function HeroKpiCard({ label, value, caption, trend }: {
  label: string
  value: string | number
  caption?: string
  trend?: { label: string; data: { label: string; value: number }[] }
}) {
  return (
    <div className="rounded-xl p-6 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--color-leaf) 0%, var(--color-leaf-hover) 100%)' }}>
      <p className="font-display text-4xl font-bold">{value}</p>
      <p className="mt-1 text-sm opacity-90">{label}</p>
      {caption && <p className="mt-1 text-xs opacity-70">{caption}</p>}
      {trend && (
        <div className="mt-4">
          <p className="text-[10px] uppercase tracking-widest opacity-70 mb-1">{trend.label}</p>
          <ResponsiveContainer width="100%" height={60}>
            <AreaChart data={trend.data}>
              <defs>
                <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.6)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="value" stroke="rgba(255,255,255,0.9)" strokeWidth={2} fill="url(#heroFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

/* =================== LIST CARD =================== */

type ListItem = { label: string; sublabel?: string; value: string | number; href?: string }
export function ListCard({ title, subtitle, items, action, emptyText = 'Nothing to show' }: {
  title: string; subtitle?: string; items: ListItem[]; action?: React.ReactNode; emptyText?: string
}) {
  return (
    <Card title={title} subtitle={subtitle} action={action}>
      {items.length === 0 ? (
        <p className="text-sm text-[color:var(--color-ink-soft)] text-center py-8">{emptyText}</p>
      ) : (
        <ul className="divide-y rule -mx-2">
          {items.map((it, i) => {
            const row = (
              <div className="flex items-center justify-between gap-3 px-2 py-3 hover:bg-[color:var(--color-bg-2)] rounded transition">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{it.label}</p>
                  {it.sublabel && <p className="text-xs text-[color:var(--color-ink-muted)] truncate">{it.sublabel}</p>}
                </div>
                <span className="font-display text-base font-bold shrink-0">{it.value}</span>
              </div>
            )
            return (
              <li key={i}>
                {it.href ? <Link href={it.href} className="block">{row}</Link> : row}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

/* =================== ICON PACK (SVG) =================== */

export const Icon = {
  grid: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  check: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
  users: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  user: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  tool: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>,
  chart: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>,
  book: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
  mic: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  shop: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>,
  settings: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  trending: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  wallet: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h16v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/></svg>,
  map: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>,
}

/* Color constants for charts — map to our palette */
export const COLORS = {
  leaf: '#2F5240',
  leafLight: '#4A7A5F',
  gold: '#B8864B',
  goldLight: '#D4A76A',
  danger: '#B84949',
  ink: '#1A1D1B',
  muted: '#A0A896',
}
