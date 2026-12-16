import type { Metadata } from 'next'
import { getHouses } from '@/lib/data'
import { InlineTable } from '@/components/admin/InlineTable'
import { saveHouse } from '../../actions'

export const metadata: Metadata = { title: 'Проекты домов' }
export const dynamic = 'force-dynamic'

const MAT: Record<string, string> = { frame: 'каркас', timber: 'клеёный брус', aerated: 'газобетон', brick: 'кирпич' }

export default function HousesAdmin() {
  const houses = getHouses()
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Проекты домов</h1>
          <p>Цена под ключ, срок строительства и минимальный участок. Измените значение и нажмите «Сохранить» или Enter.</p>
        </div>
      </header>
      <section className="adm-card" style={{ padding: 0 }}>
        <InlineTable
          save={saveHouse}
          cols={[
            { key: 'price', label: 'Цена под ключ', type: 'money', suffix: '₽', width: 190 },
            { key: 'area', label: 'Площадь', type: 'num', suffix: 'м²', width: 120 },
            { key: 'days', label: 'Срок', type: 'int', suffix: 'дн.', width: 110 },
            { key: 'plotMin', label: 'Участок от', type: 'num', suffix: 'сот.', width: 120 },
          ]}
          rows={houses.map((h) => ({
            id: h.id,
            title: h.name.ru,
            sub: `${MAT[h.material] ?? h.material} · ${h.floors} эт. · ${h.bedrooms} спальни`,
            href: `/ru/houses/${h.slug}`,
            img: h.img,
            values: { price: h.price, area: h.area, days: h.days, plotMin: h.plotMin },
          }))}
        />
      </section>
    </>
  )
}
