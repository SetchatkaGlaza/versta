import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getHouses } from '@/lib/data'
import { getDict, hasLocale } from '@/lib/i18n'
import { HouseCard } from '@/components/HouseCard'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[lang]/houses'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const t = getDict(lang)
  return { title: t.houses.title, description: t.houses.lead, alternates: { languages: { ru: '/ru/houses', en: '/en/houses' } } }
}

export default async function HousesPage({ params }: PageProps<'/[lang]/houses'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = getDict(lang)
  const houses = getHouses()
  return (
    <>
      <div className="wrap page-head">
        <div className="eyebrow">{t.nav.houses}</div>
        <h1>{t.houses.title}</h1>
        <p>{t.houses.lead}</p>
      </div>
      <div className="wrap" style={{ paddingBottom: 'clamp(56px, 8vw, 96px)' }}>
        <div className="hgrid">
          {houses.map((h) => (
            <HouseCard key={h.slug} h={h} lang={lang} />
          ))}
        </div>
      </div>
    </>
  )
}
