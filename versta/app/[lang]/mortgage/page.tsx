import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPlot, getPrograms, getVillage } from '@/lib/data'
import { fmtMln, getDict, hasLocale } from '@/lib/i18n'
import { MortgageCalc } from '@/components/MortgageCalc'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[lang]/mortgage'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const t = getDict(lang)
  return { title: t.mortgage.title, description: t.mortgage.lead, alternates: { languages: { ru: '/ru/mortgage', en: '/en/mortgage' } } }
}

export default async function MortgagePage({ params, searchParams }: PageProps<'/[lang]/mortgage'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = getDict(lang)
  const sp = await searchParams
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) as string | undefined
  const programs = getPrograms()

  // пришли из карточки участка: ?village=…&plot=12 — берём цену из базы, а не из адреса
  const vslug = one('village')
  const pnum = Number(one('plot'))
  const plot = vslug && pnum ? getPlot(vslug, pnum) : null
  const village = vslug ? getVillage(vslug) : null
  const fromUrl = Number(one('price'))
  const price = plot?.price ?? (fromUrl > 0 && fromUrl < 100_000_000 ? fromUrl : 1_200_000)
  const house = 8_900_000
  const avail = village ? programs.filter((p) => village.mortgage.includes(p.code)) : programs

  return (
    <>
      <div className="wrap page-head">
        <div className="eyebrow">{t.nav.mortgage}</div>
        <h1>{t.mortgage.title}</h1>
        <p>{t.mortgage.lead}</p>
        {plot && village && (
          <p style={{ marginTop: 16 }}>
            <span className="badge">
              {t.form.plotLabel(plot.num, village.name[lang])} · {fmtMln(lang, plot.price)}
            </span>
          </p>
        )}
      </div>
      <div className="wrap" style={{ paddingBottom: 'clamp(40px, 6vw, 72px)' }}>
        <MortgageCalc
          lang={lang}
          programs={avail}
          price={price}
          presets={{ plot: price, house: price + house }}
          initialProgram={one('program')}
          village={village?.slug}
          plot={plot?.num}
        />
      </div>
      <section className="section section--alt">
        <div className="wrap">
          <h2 style={{ marginBottom: 24 }}>{t.mortgage.who}</h2>
          <div className="comms" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
            {programs.map((p) => (
              <div key={p.code} className="comm" style={{ display: 'grid', gap: 6 }}>
                <b style={{ fontSize: 15, color: 'var(--ink)' }}>{p.name[lang]}</b>
                <span style={{ fontSize: 28, fontWeight: 800, color: 'var(--green)' }}>{p.rate}%</span>
                <span className="muted" style={{ fontWeight: 400, fontSize: 14 }}>
                  {p.who[lang]}
                </span>
                <span style={{ fontSize: 13 }}>
                  {t.common.from} {p.minDown}% · {t.mortgage.limit(fmtMln(lang, p.maxLoan))} · {t.mortgage.yearsVal(p.maxYears)}
                </span>
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 13, marginTop: 20 }}>
            {t.mortgage.disclaimer}
          </p>
        </div>
      </section>
    </>
  )
}
