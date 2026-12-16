import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPlots, getPrograms, getVillage, getVillages } from '@/lib/data'
import { fmtMln, fmtNum, getDict, hasLocale, type Lang } from '@/lib/i18n'
import { Genplan } from '@/components/Genplan'
import { Gallery } from '@/components/Gallery'
import { Tour360 } from '@/components/Tour360'
import { VillagesMap } from '@/components/VillagesMap'
import { MortgageCalc } from '@/components/MortgageCalc'
import { LeadForm } from '@/components/LeadForm'
import { LeadButton } from '@/components/LeadModal'
import { VillageCard } from '@/components/VillageCard'
import { Icon, type IconName } from '@/components/Icon'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps<'/[lang]/villages/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params
  if (!hasLocale(lang)) return {}
  const v = getVillage(slug)
  if (!v || !v.published) return {}
  const t = getDict(lang)
  const free = v.stats.free
  return {
    title: v.name[lang],
    description: `${v.tagline[lang]}. ${free} ${lang === 'ru' ? 'свободных участков' : 'plots available'}${v.stats.priceFrom ? `, ${t.common.from} ${fmtMln(lang, v.stats.priceFrom)}` : ''}.`,
    openGraph: { images: [v.cover] },
    alternates: { languages: { ru: `/ru/villages/${slug}`, en: `/en/villages/${slug}` } },
  }
}

export default async function VillagePage({ params }: PageProps<'/[lang]/villages/[slug]'>) {
  const { lang, slug } = await params
  if (!hasLocale(lang)) notFound()
  const v = getVillage(slug)
  if (!v || !v.published) notFound()
  const t = getDict(lang)
  const tv = t.village
  const plots = getPlots(v.id)
  const programs = getPrograms().filter((p) => v.mortgage.includes(p.code))
  // для карточки участка — самая выгодная доступная программа
  const best = [...programs].sort((a, b) => a.rate - b.rate)[0]
  const s = v.stats
  const others = getVillages().filter((x) => x.slug !== v.slug).slice(0, 3)
  const medianPrice = (() => {
    const free = plots.filter((p) => p.status === 'free').map((p) => p.price).sort((a, b) => a - b)
    return free.length ? free[Math.floor(free.length / 2)] : 1_000_000
  })()

  const comms: { icon: IconName; label: string; value: string; soon?: boolean }[] = [
    { icon: 'gas', label: t.comms.gas, value: v.comms.gas === true ? t.comms.gasYes : v.comms.gas === 'soon' ? t.comms.gasSoon : t.comms.gasNo, soon: v.comms.gas !== true },
    { icon: 'bolt', label: t.comms.power, value: t.comms.powerVal(v.comms.power) },
    { icon: 'drop', label: t.comms.water, value: v.comms.water === 'central' ? t.comms.waterCentral : t.comms.waterWell },
    { icon: 'pipe', label: t.comms.sewer, value: v.comms.sewer === 'central' ? t.comms.sewerCentral : t.comms.sewerSeptic },
    { icon: 'road', label: t.comms.roads, value: v.comms.roads === 'asphalt' ? t.comms.roadsAsphalt : t.comms.roadsGravel, soon: v.comms.roads !== 'asphalt' },
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: v.name[lang],
    description: v.about[lang],
    geo: { '@type': 'GeoCoordinates', latitude: v.lat, longitude: v.lng },
    image: v.cover,
    address: { '@type': 'PostalAddress', addressRegion: lang === 'ru' ? 'Вологодская область' : 'Vologda Oblast', addressCountry: 'RU' },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="vhero">
        <Image className="hero__img" src={v.cover} alt="" fill sizes="100vw" preload fetchPriority="high" loading="eager" quality={70} />
        <div className="wrap vhero__in">
          <nav className="crumbs" aria-label="Breadcrumbs">
            <Link href={`/${lang}`}>{lang === 'ru' ? 'Главная' : 'Home'}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/${lang}/villages`}>{tv.breadcrumbs}</Link>
          </nav>
          <div className="chips" style={{ marginBottom: 14 }}>
            <span className="badge badge--dark">{t.stage[v.stage]}</span>
            <span className="badge badge--dark">{v.district[lang]}</span>
          </div>
          <h1>{v.name[lang]}</h1>
          <p className="vhero__tag">{v.tagline[lang]}</p>
          <dl className="facts">
            <div>
              <dt>{tv.facts.from}</dt>
              <dd>{s.priceFrom ? `${t.common.from} ${fmtMln(lang, s.priceFrom)}` : t.villages.soldOut}</dd>
            </div>
            <div>
              <dt>{tv.facts.area}</dt>
              <dd>
                {s.sotkiMin != null ? `${fmtNum(lang, Math.floor(s.sotkiMin))}–${fmtNum(lang, Math.ceil(s.sotkiMax ?? s.sotkiMin))} ${t.common.sotki}` : '—'}
              </dd>
            </div>
            <div>
              <dt>{tv.facts.free}</dt>
              <dd>
                {s.free} / {s.total}
              </dd>
            </div>
            <div>
              <dt>{tv.facts.drive}</dt>
              <dd>
                {v.km} {t.common.km} · {v.minutes} {t.common.minutes}
              </dd>
            </div>
            <div>
              <dt>{tv.facts.stage}</dt>
              <dd>{t.stage[v.stage]}</dd>
            </div>
            <div>
              <dt>{tv.facts.year}</dt>
              <dd>{v.year}</dd>
            </div>
          </dl>
        </div>
      </section>

      <nav className="subnav" aria-label={v.name[lang]}>
        <div className="wrap subnav__in">
          <a href="#plan">{tv.planShort}</a>
          <a href="#about">{tv.aboutTitle}</a>
          {v.tourData && <a href="#tour">{tv.tourTitle}</a>}
          <a href="#location">{tv.locationTitle}</a>
          <a href="#mortgage">{t.nav.mortgage}</a>
          <LeadButton className="btn btn--accent btn--sm" ctx={{ kind: 'viewing', village: v.slug, label: v.name[lang] }}>
            {tv.formTitle}
          </LeadButton>
        </div>
      </nav>

      <section className="section" id="plan">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>{tv.planTitle}</h2>
              <p>{tv.planLead}</p>
            </div>
          </div>
          <Genplan
            lang={lang}
            village={{ slug: v.slug, name: v.name[lang] }}
            geometry={v.geometry}
            plots={plots.map(({ id, num, poly, center, sotki, street, features, status, price }) => ({ id, num, poly, center, sotki, street, features, status, price }))}
            program={{ code: best.code, rate: best.rate, minDown: best.minDown, name: best.name[lang] }}
          />
        </div>
      </section>

      <section className="section section--alt" id="about">
        <div className="wrap split">
          <div className="prose">
            <h2>{tv.aboutTitle}</h2>
            <p>{v.about[lang]}</p>
            <h3 style={{ marginTop: 16 }}>{tv.infraTitle}</h3>
            <ul className="list-ok">
              {v.infra.map((i) => (
                <li key={i.ru}>
                  <Icon name="check" /> {i[lang]}
                </li>
              ))}
            </ul>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            <h3>{t.comms.title}</h3>
            <div className="comms">
              {comms.map((c) => (
                <div key={c.label} className={`comm${c.soon ? ' comm--soon' : ''}`}>
                  <Icon name={c.icon} />
                  <div>
                    <b>{c.label}</b>
                    <span>{c.value}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="chips" style={{ marginTop: 8 }}>
              {v.nature.map((n) => (
                <span key={n} className="badge">
                  <Icon name={n === 'lake' || n === 'river' ? 'wave' : 'tree'} size={14} /> {t.nature[n]}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="wrap" style={{ marginTop: 48 }}>
          <h3 style={{ marginBottom: 20 }}>{tv.galleryTitle}</h3>
          <Gallery images={v.gallery} alt={v.name[lang]} closeLabel={t.nav.close} />
        </div>
      </section>

      {v.tourData && (
        <section className="section" id="tour">
          <div className="wrap">
            <div className="section-head">
              <div>
                <div className="eyebrow">360°</div>
                <h2>{tv.tourTitle}</h2>
                <p>{tv.tourHint}</p>
              </div>
            </div>
            <Tour360 lang={lang} tour={v.tourData} title={v.name[lang]} />
          </div>
        </section>
      )}

      <section className={`section${v.tourData ? ' section--alt' : ''}`} id="location">
        <div className="wrap split" style={{ alignItems: 'stretch' }}>
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            <h2>{tv.locationTitle}</h2>
            <p className="muted" style={{ fontSize: 17 }}>
              {tv.locationLead(v.km, v.minutes)}
            </p>
            <p>{v.district[lang]}</p>
            <div>
              <a className="btn btn--ghost" href={`https://yandex.ru/maps/?rtext=~${v.lat},${v.lng}&rtt=auto`} target="_blank" rel="noopener noreferrer">
                <Icon name="car" /> {tv.route} <Icon name="external" />
              </a>
            </div>
          </div>
          <div style={{ minHeight: 380, borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
            <VillagesMap
              lang={lang}
              single
              villages={[{ slug: v.slug, name: v.name[lang], lat: v.lat, lng: v.lng, priceFrom: s.priceFrom, free: s.free, cover: v.cover, km: v.km, minutes: v.minutes }]}
            />
          </div>
        </div>
      </section>

      <section className="section" id="mortgage">
        <div className="wrap">
          <div className="section-head">
            <div>
              <h2>{tv.mortgageTitle}</h2>
              <p>
                {tv.programsHere}: {programs.map((p) => p.name[lang]).join(', ')}
              </p>
            </div>
          </div>
          <MortgageCalc lang={lang} programs={programs} price={medianPrice + 8_900_000} presets={{ plot: medianPrice, house: medianPrice + 8_900_000 }} village={v.slug} />
        </div>
      </section>

      <section className="section section--dark">
        <div className="wrap cta">
          <div>
            <h2>{tv.formTitle}</h2>
            <p style={{ color: '#c8d2c9', fontSize: 18, marginTop: 16, maxWidth: 520 }}>{tv.formLead}</p>
          </div>
          <LeadForm lang={lang} id="village" ctx={{ kind: 'viewing', village: v.slug, label: v.name[lang] }} />
        </div>
      </section>

      {others.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section-head">
              <h2>{tv.otherVillages}</h2>
            </div>
            <div className="vgrid">
              {others.map((o) => (
                <VillageCard key={o.slug} v={o} lang={lang as Lang} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
