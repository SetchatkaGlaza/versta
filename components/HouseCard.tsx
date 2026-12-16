import Image from 'next/image'
import Link from 'next/link'
import { fmtMln, getDict, type Lang } from '@/lib/i18n'
import type { House } from '@/lib/data'

export function HouseCard({ h, lang }: { h: House; lang: Lang }) {
  const t = getDict(lang).houses
  return (
    <Link href={`/${lang}/houses/${h.slug}`} className="hcard">
      <div className="hcard__img">
        <Image src={h.img} alt="" fill sizes="(max-width: 700px) 100vw, (max-width: 1240px) 50vw, 400px" />
        <span className="badge badge--dark">{t.materials[h.material]}</span>
      </div>
      <div className="hcard__row">
        <h3>{h.name[lang]}</h3>
        <span className="hcard__price">
          {getDict(lang).common.from} {fmtMln(lang, h.price)}
        </span>
      </div>
      <div className="hcard__specs">
        <span>{h.area} {lang === 'ru' ? 'м²' : 'm²'}</span>
        <span>
          {t.floors}: {h.floors}
        </span>
        <span>
          {t.bedrooms}: {h.bedrooms}
        </span>
        <span>{t.daysVal(h.days)}</span>
      </div>
    </Link>
  )
}
