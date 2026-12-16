import Link from 'next/link'

// not-found не получает params, поэтому текст двуязычный
export default function NotFound() {
  return (
    <div className="wrap" style={{ padding: 'clamp(80px, 14vw, 160px) var(--pad)', textAlign: 'center', display: 'grid', gap: 18, justifyItems: 'center' }}>
      <div className="eyebrow">404</div>
      <h1>Страница не найдена</h1>
      <p className="muted" style={{ fontSize: 18, maxWidth: 520 }}>
        Возможно, участок уже продан или ссылка устарела. <br />
        <span lang="en">Page not found — the plot may already be sold.</span>
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link className="btn btn--accent" href="/ru/villages">
          Посёлки
        </Link>
        <Link className="btn btn--ghost" href="/en">
          English
        </Link>
      </div>
    </div>
  )
}
