import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getHouse, getHouses, getPlots, getPrograms, getVillages } from '@/lib/data'
import { fmtMln, fmtNum, fmtPrice, getDict, hasLocale } from '@/lib/i18n'
import { MortgageCalc } from '@/components/MortgageCalc'
import { LeadButton } from '@/components/LeadModal'
import { HouseCard } from '@/components/HouseCard'
import { Icon } from '@/components/Icon'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[lang]/houses/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params
  if (!hasLocale(lang)) return {}
  const h = getHouse(slug)
  if (!h) return {}
  return {
    title: h.name[lang],
    description: `${h.lead[lang]} ${h.area} м², ${fmtMln(lang, h.price)}.`,
    openGraph: { images: [h.img] },
    alternates: { languages: { ru: `/ru/houses/${slug}`, en: `/en/houses/${slug}` } },
  }
}

export default async function HousePage({ params }: PageProps<'/[lang]/houses/[slug]'>) {
  const { lang, slug } = await params
  if (!hasLocale(lang)) notFound()
  const h = getHouse(slug)
  if (!h) notFound()
  const t = getDict(lang)
  const th = t.houses
  const m2 = lang === 'ru' ? 'м²' : 'm²'
  const villages = getVillages()
  const names = new Map(villages.map((v) => [v.slug, v.name[lang]]))
  // подходящие участки: свободные, не меньше минимальной площади, самые доступные — по одному из посёлка
  const plots = getPlots()
    .filter((p) => p.status === 'free' && p.sotki >= h.plotMin)
    .sort((a, b) => a.price - b.price)
  const picks = [...new Map(plots.map((p) => [p.villageSlug, p])).values()].slice(0, 4)
  const cheapest = picks[0]
  const floors = [1, 2].filter((f) => h.rooms.some((r) => r.floor === f)) as (1 | 2)[]
  const others = getHouses().filter((x) => x.slug !== h.slug).slice(0, 3)

  return (
    <>
      <div className="wrap page-head">
        <nav className="crumbs" aria-label="Breadcrumbs" style={{ opacity: 1 }}>
          <Link href={`/${lang}/houses`}>{th.title}</Link>
        </nav>
        <h1>{h.name[lang]}</h1>
        <p>{h.lead[lang]}</p>
      </div>
      <div className="wrap house" style={{ paddingBottom: 'clamp(40px, 6vw, 72px)' }}>
        <div className="house__img">
          <Image src={h.img} alt={h.name[lang]} width={1408} height={768} sizes="(max-width: 900px) 100vw, 60vw" preload fetchPriority="high" loading="eager" />
        </div>
        <div style={{ display: 'grid', gap: 20 }}>
          <div>
            <div className="label">{th.price}</div>
            <div className="pcard__price num">{fmtPrice(lang, h.price)}</div>
            <div className="muted" style={{ fontSize: 14 }}>
              {fmtPrice(lang, Math.round(h.price / h.area / 1000) * 1000)} / {m2}
            </div>
          </div>
          <dl className="specs">
            <div>
              <dt>{th.area}</dt>
              <dd>
                {h.area} {m2}
              </dd>
            </div>
            <div>
              <dt>{th.floors}</dt>
              <dd>{h.floors}</dd>
            </div>
            <div>
              <dt>{th.bedrooms}</dt>
              <dd>{h.bedrooms}</dd>
            </div>
            <div>
              <dt>{th.baths}</dt>
              <dd>{h.baths}</dd>
            </div>
            <div>
              <dt>{th.material}</dt>
              <dd style={{ fontSize: 15 }}>{th.materials[h.material]}</dd>
            </div>
            <div>
              <dt>{th.days}</dt>
              <dd>{th.daysVal(h.days)}</dd>
            </div>
          </dl>
          <LeadButton className="btn btn--accent btn--block" ctx={{ kind: 'house', house: h.slug, label: `${h.name[lang]} · ${fmtMln(lang, h.price)}` }}>
            {th.order}
          </LeadButton>
          <div>
            <h2 style={{ fontFamily: 'var(--sans)', fontSize: 15, fontWeight: 700, marginBottom: 10, lineHeight: 1.4 }}>{th.includes}</h2>
            <ul className="list-ok">
              {h.includes.map((i) => (
                <li key={i.ru}>
                  <Icon name="check" /> {i[lang]}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <section className="section section--alt">
        <div className="wrap">
          <h2 style={{ marginBottom: 24 }}>{th.rooms}</h2>
          <div className="rooms">
            {floors.map((f) => (
              <div key={f}>
                <h3>{th.floor(f)}</h3>
                <table>
                  <tbody>
                    {h.rooms
                      .filter((r) => r.floor === f)
                      .map((r, i) => (
                        <tr key={i}>
                          <td>{r.name[lang]}</td>
                          <td>
                            {r.m2} {m2}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      </section>

      {picks.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <div>
                <h2>{th.withPlot}</h2>
                <p>{th.withPlotNote(h.plotMin)}</p>
              </div>
            </div>
            <div className="pgrid" style={{ marginBottom: 40 }}>
              {picks.map((p) => (
                <Link key={p.id} href={`/${lang}/villages/${p.villageSlug}?plot=${p.num}#plan`} className="pitem">
                  <div className="pitem__title">
                    {t.village.plotTitle(p.num)}
                    <small>{names.get(p.villageSlug)}</small>
                  </div>
                  <div className="pitem__row">
                    <span className="pitem__price num">{fmtMln(lang, p.price + h.price)}</span>
                  </div>
                  <div className="pitem__sub">
                    {fmtNum(lang, p.sotki)} {t.common.sotki} · {fmtMln(lang, p.price)} + {fmtMln(lang, h.price)}
                  </div>
                </Link>
              ))}
            </div>
            <h3 style={{ marginBottom: 20 }}>{th.calc}</h3>
            <MortgageCalc
              lang={lang}
              programs={getPrograms()}
              price={(cheapest?.price ?? 0) + h.price}
              presets={{ house: (cheapest?.price ?? 0) + h.price }}
              initialProgram="family"
              house={h.slug}
            />
          </div>
        </section>
      )}

      <section className="section section--alt">
        <div className="wrap">
          <div className="section-head">
            <h2>{t.home.housesTitle}</h2>
          </div>
          <div className="hgrid">
            {others.map((o) => (
              <HouseCard key={o.slug} h={o} lang={lang} />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
