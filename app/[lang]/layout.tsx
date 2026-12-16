import '../globals.css'
import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { preload } from 'react-dom'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { LeadProvider } from '@/components/LeadModal'
import { getVillages } from '@/lib/data'
import { getDict, hasLocale, LOCALES, PHONE, PHONE_HREF } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }))
}

const SITE = process.env.PUBLIC_URL || 'http://localhost:3000'

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const t = getDict(lang)
  return {
    metadataBase: new URL(SITE),
    title: { default: t.meta.title, template: `%s — ${lang === 'ru' ? 'Верста' : 'Versta'}` },
    description: t.meta.description,
    openGraph: { type: 'website', siteName: lang === 'ru' ? 'Верста' : 'Versta', locale: lang === 'ru' ? 'ru_RU' : 'en_US', images: ['/img/hero.jpg'] },
    icons: { icon: '/icon.svg' },
  }
}

export const viewport: Viewport = { themeColor: '#22412e', width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = getDict(lang)
  // шрифты нужного алфавита — заранее, до разбора CSS (иначе цифры и латиница ждут второй волны)
  const fonts = [
    ...(lang === 'ru' ? ['manrope-cyrillic-wght-normal', 'cormorant-cyrillic-600-normal'] : []),
    'manrope-core-wght',
    'cormorant-core-600',
    'manrope-rub-wght',
  ]
  for (const f of fonts) preload(`/fonts/${f}.woff2`, { as: 'font', type: 'font/woff2', crossOrigin: '' })
  const villages = getVillages()

  return (
    <html lang={lang} data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="skip">
          {lang === 'ru' ? 'К содержанию' : 'Skip to content'}
        </a>
        <LeadProvider lang={lang}>
          <Header lang={lang} t={t.nav} phone={PHONE} phoneHref={PHONE_HREF} brand={lang === 'ru' ? 'Верста' : 'Versta'} />
          <main id="main">{children}</main>
          <Footer lang={lang} villages={villages} />
        </LeadProvider>
      </body>
    </html>
  )
}
