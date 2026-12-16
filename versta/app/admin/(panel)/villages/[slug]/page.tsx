import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPlotLog } from '@/lib/admin'
import { getPlots, getPrograms, getVillage } from '@/lib/data'
import { PlotsEditor } from '@/components/admin/PlotsEditor'
import { VillageForm } from '@/components/admin/VillageForm'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/admin/villages/[slug]'>): Promise<Metadata> {
  const v = getVillage((await params).slug)
  return { title: v?.name.ru ?? 'Посёлок' }
}

export default async function VillageAdmin({ params, searchParams }: PageProps<'/admin/villages/[slug]'>) {
  const { slug } = await params
  const v = getVillage(slug)
  if (!v) notFound()
  const sp = await searchParams
  const plots = getPlots(v.id)
  const log = getPlotLog({ villageId: v.id, limit: 200 })
  const g = v.geometry

  return (
    <>
      <header className="adm-head">
        <div>
          <Link href="/admin/villages" className="adm-back">
            ← Посёлки
          </Link>
          <h1>{v.name.ru}</h1>
          <p>
            {v.stats.total} участков · свободно {v.stats.free} · бронь {v.stats.reserved} · продано {v.stats.sold}
          </p>
        </div>
        <a className="btn btn--ghost btn--sm" href={`/ru/villages/${v.slug}`} target="_blank" rel="noreferrer">
          На сайте ↗
        </a>
      </header>
      <PlotsEditor
        villageId={v.id}
        initialPlot={Number(sp.plot) || null}
        geometry={{ w: g.w, h: g.h, boundary: g.boundary, water: g.water ?? null, roads: g.roads, zones: g.zones.map((z) => z.poly) }}
        plots={plots.map((p) => ({ id: p.id, num: p.num, poly: p.poly, center: p.center, sotki: p.sotki, price: p.price, status: p.status, street: p.street.split('|')[0], features: p.features }))}
        log={log}
      />
      <VillageForm
        village={{
          id: v.id,
          name: v.name,
          tagline: v.tagline,
          about: v.about,
          stage: v.stage,
          year: v.year,
          km: v.km,
          minutes: v.minutes,
          gas: v.comms.gas,
          mortgage: v.mortgage,
          published: v.published,
        }}
        programs={getPrograms({ all: true }).map((p) => ({ code: p.code, name: p.name.ru }))}
      />
    </>
  )
}
