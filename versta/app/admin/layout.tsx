import '../globals.css'
import './admin.css'
import type { Metadata, Viewport } from 'next'
import { preload } from 'react-dom'

export const metadata: Metadata = {
  title: { default: 'Админка — Верста', template: '%s — админка Версты' },
  robots: { index: false, follow: false },
  icons: { icon: '/icon.svg' },
}
export const viewport: Viewport = { themeColor: '#18231c', width: 'device-width', initialScale: 1 }

export default function AdminRoot({ children }: LayoutProps<'/admin'>) {
  for (const f of ['manrope-cyrillic-wght-normal', 'manrope-core-wght', 'manrope-rub-wght']) preload(`/fonts/${f}.woff2`, { as: 'font', type: 'font/woff2', crossOrigin: '' })
  return (
    <html lang="ru">
      <body className="adm-body">{children}</body>
    </html>
  )
}
