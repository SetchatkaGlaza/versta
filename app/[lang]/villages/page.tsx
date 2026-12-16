import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPrograms, getVillages } from '@/lib/data'
import { parseVillageFilter } from '@/lib/filters'
import { getDict, hasLocale } from '@/lib/i18n'
import { VillagesCatalog } from '@/components/VillagesCatalog'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[lang]/villages'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const t = getDict(lang)
  return { title: t.villages.title, description: t.villages.lead, alternates: { languages: { ru: '/ru/villages', en: '/en/villages' } } }
}

export default async function VillagesPage({ params, searchParams }: PageProps<'/[lang]/villages'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = getDict(lang)
  const sp = await searchParams
  // в клиент — только то, что нужно карточкам и карте (без геометрии генпланов)
  const villages = getVillages().map(({ slug, name, tagline, km, minutes, cover, stage, tour, comms, nature, direction, mortgage, lat, lng, stats }) => ({
    slug, name, tagline, km, minutes, cover, stage, tour, comms, nature, direction, mortgage, lat, lng, stats,
  }))
  const programs = getPrograms().map((p) => ({ code: p.code, name: p.name[lang] }))

  return (
    <>
      <div className="wrap page-head">
        <div className="eyebrow">{t.nav.villages}</div>
        <h1>{t.villages.title}</h1>
        <p>{t.villages.lead}</p>
      </div>
      <div className="wrap" style={{ paddingBottom: 'clamp(56px, 8vw, 96px)' }}>
        <VillagesCatalog lang={lang} villages={villages} initial={parseVillageFilter(sp)} programs={programs} />
      </div>
    </>
  )
}
