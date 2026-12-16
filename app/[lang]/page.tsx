import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getHouses, getPrograms, getTotals, getVillages } from '@/lib/data'
import { fmtMln, fmtNum, getDict, hasLocale, PHONE, PHONE_HREF } from '@/lib/i18n'
import { VillageCard } from '@/components/VillageCard'
import { VillagesMap } from '@/components/VillagesMap'
import { MortgageCalc } from '@/components/MortgageCalc'
import { LeadForm } from '@/components/LeadForm'
import { HouseCard } from '@/components/HouseCard'
import { Icon } from '@/components/Icon'

export const dynamic = 'force-dynamic'

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const t = getDict(lang)
  const villages = getVillages()
  const totals = getTotals()
  const houses = getHouses()
  const programs = getPrograms()
  const budgets = [1_000_000, 1_500_000, 2_000_000]
  const plotPrice = 1_200_000
  const house = houses.find((h) => h.slug === 'kedr-112') ?? houses[0]

  return (
    <>
      <section className="hero">
        <Image className="hero__img" src="/img/hero.jpg" alt="" fill sizes="100vw" preload fetchPriority="high" loading="eager" quality={70} />
        <div className="wrap hero__in">
          <div>
            <div className="eyebrow">{t.home.eyebrow}</div>
            <h1>{t.home.title}</h1>
            <p className="hero__lead">{t.home.lead}</p>
            <div className="hero__ctas">
              <Link className="btn btn--accent" href={`/${lang}/villages`}>
                {t.home.ctaVillages} <Icon name="arrow" />
              </Link>
              <Link className="btn btn--ghost" href={`/${lang}/plots`}>
                {t.home.ctaPlots}
              </Link>
            </div>
            <div className="hero__stats">
              <div>
                <b>{villages.length}</b>
                <span>{t.home.stats.villages}</span>
              </div>
              <div>
                <b className="num">{totals.free}</b>
                <span>{t.home.stats.free}</span>
              </div>
              <div>
                <b>
                  {t.common.from} {fmtMln(lang, totals.priceFrom)}
                </b>
                <span>{t.home.stats.from}</span>
              </div>
              <div>
                <b className="num">{fmtNum(lang, 1200)}</b>
                <span>{t.home.stats.homes}</span>
              </div>
            </div>
          </div>
          <form className="pick" action={`/${lang}/plots`} method="get">
            <h2>{t.home.pickTitle}</h2>
            <label className="field">
              <span>{t.plots.village}</span>
              <select className="select" name="village" defaultValue="">
                <option value="">{t.common.all}</option>
                {villages.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    {v.name[lang]} · {v.km} {t.common.km}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t.home.pickBudget}</span>
              <select className="select" name="price_max" defaultValue="">
                <option value="">{t.home.pickAny}</option>
                {budgets.map((b) => (
                  <option key={b} value={b}>
                    {fmtMln(lang, b)}
                  </option>
                ))}
              </select>
            </label>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="label" style={{ marginBottom: 8 }}>
                {t.plots.features}
              </legend>
              <div className="chips">
                {(['water', 'forest', 'corner'] as const).map((f) => (
                  <label className="chip" key={f}>
                    <input type="checkbox" name="f" value={f} />
                    {t.feature[f]}
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn btn--block">{t.home.pickBtn}</button>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">{t.nav.villages}</div>
              <h2>{t.home.villagesTitle}</h2>
              <p>{t.home.villagesLead}</p>
            </div>
            <Link className="btn btn--ghost" href={`/${lang}/villages`}>
              {t.villages.map} <Icon name="map" />
            </Link>
          </div>
          <div className="vgrid">
            {villages.map((v) => (
              <VillageCard key={v.slug} v={v} lang={lang} />
            ))}
          </div>
        </div>
      </section>

      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>{t.home.mapTitle}</h2>
              <p>{t.home.mapLead}</p>
            </div>
          </div>
          <div style={{ height: 'min(560px, 70svh)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
            <VillagesMap
              lang={lang}
              villages={villages.map((v) => ({
                slug: v.slug,
                name: v.name[lang],
                lat: v.lat,
                lng: v.lng,
                priceFrom: v.stats.priceFrom,
                free: v.stats.free,
                cover: v.cover,
                km: v.km,
                minutes: v.minutes,
              }))}
            />
          </div>
        </div>
      </section>

      <section className="section section--dark">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow" style={{ color: '#f0c9a6' }}>
                {lang === 'ru' ? 'Верста' : 'Versta'}
              </div>
              <h2>{t.home.whyTitle}</h2>
            </div>
          </div>
          <div className="why">
            {t.home.why.map(([title, text], i) => (
              <div key={title}>
                <span className="n">0{i + 1}</span>
                <b>{title}</b>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split" style={{ alignItems: 'center' }}>
          <Link href={`/${lang}/villages/kubenskiy-bereg#tour`} className="tour" style={{ display: 'block' }}>
            <span className="tour__poster">
              <Image src="/tour/kubena-shore-preview.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 55vw" />
              <span className="tour__play">
                <span>360°</span>
                <span>{t.home.tourCta}</span>
              </span>
            </span>
          </Link>
          <div>
            <div className="eyebrow">{t.village.tourTitle}</div>
            <h2>{t.home.tourTitle}</h2>
            <p className="muted" style={{ fontSize: 17, margin: '16px 0 24px' }}>
              {t.home.tourLead}
            </p>
            <Link className="btn" href={`/${lang}/villages/kubenskiy-bereg#tour`}>
              <Icon name="pano" /> {t.home.tourCta}
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">{t.nav.houses}</div>
              <h2>{t.home.housesTitle}</h2>
              <p>{t.home.housesLead}</p>
            </div>
            <Link className="btn btn--ghost" href={`/${lang}/houses`}>
              {t.home.housesAll} <Icon name="arrow" />
            </Link>
          </div>
          <div className="hgrid">
            {houses.slice(0, 3).map((h) => (
              <HouseCard key={h.slug} h={h} lang={lang} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="mortgage">
        <div className="wrap">
          <div className="section-head">
            <div>
              <div className="eyebrow">{t.nav.mortgage}</div>
              <h2>{t.home.mortgageTitle}</h2>
              <p>{t.home.mortgageLead}</p>
            </div>
          </div>
          <MortgageCalc lang={lang} programs={programs} price={plotPrice + house.price} presets={{ plot: plotPrice, house: plotPrice + house.price }} />
        </div>
      </section>

      <section className="section section--dark">
        <div className="wrap cta">
          <div>
            <h2>{t.home.ctaTitle}</h2>
            <p style={{ color: '#c8d2c9', fontSize: 18, marginTop: 16, maxWidth: 520 }}>{t.home.ctaLead}</p>
            <div className="cta__contacts">
              <a href={PHONE_HREF}>{PHONE}</a>
              <span style={{ color: '#c8d2c9' }}>{t.footer.hours}</span>
            </div>
          </div>
          <LeadForm lang={lang} id="home" ctx={{ kind: 'viewing', title: t.village.formTitle, lead: t.village.formLead }} />
        </div>
      </section>
    </>
  )
}
