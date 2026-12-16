'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITEMS = [
  { href: '/admin', label: 'Сводка', icon: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z' },
  { href: '/admin/leads', label: 'Заявки', icon: 'M4 4h16v12H5.2L4 17.2zM8 9h8M8 12h5' },
  { href: '/admin/villages', label: 'Посёлки и участки', icon: 'M3 20h18M5 20V10l7-5 7 5v10M10 20v-5h4v5' },
  { href: '/admin/houses', label: 'Проекты домов', icon: 'M4 11 12 4l8 7v9H4zM9 20v-6h6v6' },
  { href: '/admin/programs', label: 'Ипотека', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
]

export function AdminNav({ fresh }: { fresh: number }) {
  const path = usePathname()
  return (
    <nav className="adm-nav" aria-label="Разделы">
      {ITEMS.map((i) => {
        const on = i.href === '/admin' ? path === '/admin' : path.startsWith(i.href)
        return (
          <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={i.icon} />
            </svg>
            <span>{i.label}</span>
            {i.href === '/admin/leads' && fresh > 0 && <b className="adm-nav__count">{fresh}</b>}
          </Link>
        )
      })}
    </nav>
  )
}
