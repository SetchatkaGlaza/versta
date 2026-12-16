import Image from 'next/image'
import Link from 'next/link'
import { fmtMln, getDict, pl, type Lang } from '@/lib/i18n'
import type { Village } from '@/lib/data'
import { Icon } from './Icon'

export type VillageCardData = Pick<
  Village,
  'slug' | 'name' | 'tagline' | 'km' | 'minutes' | 'cover' | 'stage' | 'tour' | 'comms' | 'nature' | 'direction' | 'mortgage' | 'lat' | 'lng' | 'stats'
>

export function VillageCard({ v, lang, eager, active }: { v: VillageCardData; lang: Lang; eager?: boolean; active?: boolean }) {
  const t = getDict(lang)
  const s = v.stats
  const pct = (n: number) => `${s.total ? (n / s.total) * 100 : 0}%`
  return (
    <Link href={`/${lang}/villages/${v.slug}`} className={`vcard${active ? ' vcard--active' : ''}`} data-slug={v.slug}>
      <div className="vcard__img">
        <Image src={v.cover} alt="" fill sizes="(max-width: 700px) 100vw, (max-width: 1240px) 50vw, 400px" loading={eager ? 'eager' : 'lazy'} />
        <div className="vcard__badges">
          <span className="badge badge--dark">{t.stage[v.stage]}</span>
          {v.comms.gas === true && (
            <span className="badge badge--dark">
              <Icon name="gas" size={13} /> {t.comms.gas}
            </span>
          )}
          {v.mortgage.includes('rural') && <span className="badge badge--accent">3%</span>}
          {v.tour && (
            <span className="badge badge--dark">
              <Icon name="pano" size={13} /> 360°
            </span>
          )}
        </div>
      </div>
      <div className="vcard__body">
        <h3>{v.name[lang]}</h3>
        <div className="vcard__meta">
          <span>
            <Icon name="car" /> {v.km} {t.common.km} · {v.minutes} {t.common.minutes}
          </span>
          <span>
            <Icon name="pin" /> {t.direction[v.direction]}
          </span>
          {v.nature.slice(0, 2).map((n) => (
            <span key={n}>
              <Icon name={n === 'lake' || n === 'river' ? 'wave' : 'tree'} /> {t.nature[n]}
            </span>
          ))}
        </div>
        <p className="vcard__tag">{v.tagline[lang]}</p>
        <div className="vcard__foot">
          <div className="vcard__price">
            {s.priceFrom ? (
              <>
                <small>{t.common.from} </small>
                {fmtMln(lang, s.priceFrom)}
              </>
            ) : (
              <small>{t.villages.soldOut}</small>
            )}
          </div>
          <div className="vcard__free">
            {s.free} {pl(lang, s.free, t.common.free)}
            <div className="bar" aria-hidden="true">
              <i style={{ width: pct(s.free), background: 'var(--free)' }} />
              <i style={{ width: pct(s.reserved), background: 'var(--reserved)' }} />
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}
