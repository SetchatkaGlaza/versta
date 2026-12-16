// 404 для адресов, которые не попали ни в /ru|/en, ни в /admin (например, /admin/что-то-не-то)
import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Страница не найдена — Верста', robots: { index: false } }

export default function GlobalNotFound() {
  return (
    <html lang="ru">
      <body>
        <main className="wrap" style={{ minHeight: '100svh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 18, textAlign: 'center' }}>
          <div className="eyebrow">404</div>
          <h1>Страница не найдена</h1>
          <p className="muted" style={{ fontSize: 18, maxWidth: 520 }}>
            Ссылка устарела или участок уже продан. <span lang="en">Page not found.</span>
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <a className="btn btn--accent" href="/ru">
              На главную
            </a>
            <a className="btn btn--ghost" href="/en">
              English
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
