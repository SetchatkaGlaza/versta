// Языковые префиксы: всё, что без /ru или /en, уводим на язык браузера (по умолчанию — русский).
// /admin без сессии — на страницу входа (настоящая проверка подписи — в lib/auth.ts).
import { NextResponse, type NextRequest } from 'next/server'

const LOCALES = ['ru', 'en']

function pickLocale(req: NextRequest): string {
  const saved = req.cookies.get('lang')?.value
  if (saved && LOCALES.includes(saved)) return saved
  const al = (req.headers.get('accept-language') ?? '').toLowerCase()
  const first = al.split(',')[0]?.trim() ?? ''
  return first.startsWith('en') && !al.includes('ru') ? 'en' : 'ru'
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (pathname.startsWith('/admin')) {
    if (pathname !== '/admin/login' && !req.cookies.has('versta_admin')) {
      const url = req.nextUrl.clone()
      url.pathname = '/admin/login'
      url.search = ''
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return NextResponse.next()

  const url = req.nextUrl.clone()
  url.pathname = `/${pickLocale(req)}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/((?!_next|api|img|tour|fonts|favicon.ico|icon.svg|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.[a-z0-9]+$).*)'],
}
