import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getVillages } from '@/lib/data'
import { fmtPrice } from '@/lib/i18n'

export const metadata: Metadata = { title: 'Посёлки' }
export const dynamic = 'force-dynamic'

const STAGE: Record<string, string> = { selling: 'Продажи', building: 'Строится', done: 'Заселён' }

export default function VillagesAdmin() {
  const villages = getVillages({ all: true })
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Посёлки и участки</h1>
          <p>Статусы и цены участков меняются прямо на генплане — сайт обновляется сразу.</p>
        </div>
      </header>
      <div className="adm-vgrid">
        {villages.map((v) => (
          <Link key={v.id} href={`/admin/villages/${v.slug}`} className="adm-vcard">
            <Image src={v.cover} alt="" width={480} height={270} sizes="320px" quality={70} />
            <div>
              <h2>
                {v.name.ru}
                {!v.published && <span className="badge">скрыт</span>}
              </h2>
              <p>
                {STAGE[v.stage]} · {v.km} км · от {v.stats.priceFrom ? fmtPrice('ru', v.stats.priceFrom) : '—'}
              </p>
              <div className="adm-split">
                <i className="sold" style={{ flex: v.stats.sold }} />
                <i className="reserved" style={{ flex: v.stats.reserved }} />
                <i className="free" style={{ flex: v.stats.free }} />
              </div>
              <p className="adm-legend">
                <span className="dot free" /> {v.stats.free} <span className="dot reserved" /> {v.stats.reserved} <span className="dot sold" /> {v.stats.sold}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
