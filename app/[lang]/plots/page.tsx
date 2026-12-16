import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPlots, getVillages } from '@/lib/data'
import { parsePlotFilter } from '@/lib/filters'
import { getDict, hasLocale } from '@/lib/i18n'
import { PlotsFinder } from '@/components/PlotsFinder'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[lang]/plots'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const t = getDict(lang)
  return { title: t.plots.title, description: t.plots.lead, alternates: { languages: { ru: '/ru/plots', en: '/en/plots' } } }
}

export default async function PlotsPage({ params, searchParams }: PageProps<'/[lang]/plots'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = getDict(lang)
  const sp = await searchParams
  const villages = getVillages()
  const plots = getPlots().map((p) => {
    const xs = p.poly.map((q) => q[0])
    const ys = p.poly.map((q) => q[1])
    const x0 = Math.min(...xs)
    const y0 = Math.min(...ys)
    const w = Math.max(...xs) - x0
    const h = Math.max(...ys) - y0
    const k = 46 / Math.max(w, h)
    const ox = (50 - w * k) / 2
    const oy = (50 - h * k) / 2
    const d = 'M' + p.poly.map((q) => `${(ox + (q[0] - x0) * k).toFixed(1)},${(oy + (q[1] - y0) * k).toFixed(1)}`).join('L') + 'Z'
    return {
      id: p.id,
      villageSlug: p.villageSlug,
      num: p.num,
      sotki: p.sotki,
      price: p.price,
      status: p.status,
      features: p.features,
      street: p.street,
      w,
      h,
      d,
    }
  })

  return (
    <>
      <div className="wrap page-head">
        <div className="eyebrow">{t.nav.plots}</div>
        <h1>{t.plots.title}</h1>
        <p>{t.plots.lead}</p>
      </div>
      <div className="wrap" style={{ paddingBottom: 'clamp(56px, 8vw, 96px)' }}>
        <PlotsFinder
          lang={lang}
          plots={plots}
          villages={villages.map((v) => ({ slug: v.slug, name: v.name[lang], free: v.stats.free }))}
          gasVillages={villages.filter((v) => v.comms.gas === true).map((v) => v.slug)}
          initial={parsePlotFilter(sp)}
        />
      </div>
    </>
  )
}
