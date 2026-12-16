import type { Metadata } from 'next'
import { getPrograms } from '@/lib/data'
import { InlineTable } from '@/components/admin/InlineTable'
import { saveProgram } from '../../actions'

export const metadata: Metadata = { title: 'Ипотека' }
export const dynamic = 'force-dynamic'

export default function ProgramsAdmin() {
  const programs = getPrograms({ all: true })
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Ипотечные программы</h1>
          <p>Ставки и лимиты, по которым считает калькулятор на сайте. Сумма сверх лимита считается по рыночной ставке.</p>
        </div>
      </header>
      <section className="adm-card" style={{ padding: 0 }}>
        <InlineTable
          save={saveProgram}
          cols={[
            { key: 'rate', label: 'Ставка', type: 'num', suffix: '%', width: 110 },
            { key: 'minDown', label: 'Взнос от', type: 'num', suffix: '%', width: 110 },
            { key: 'maxLoan', label: 'Лимит кредита', type: 'money', suffix: '₽', width: 180 },
            { key: 'maxYears', label: 'Срок до', type: 'int', suffix: 'лет', width: 110 },
            { key: 'active', label: 'На сайте', type: 'bool', width: 90 },
          ]}
          rows={programs.map((p) => ({
            id: p.id,
            title: p.name.ru,
            sub: p.who.ru,
            values: { rate: p.rate, minDown: p.minDown, maxLoan: p.maxLoan, maxYears: p.maxYears, active: p.active },
          }))}
        />
      </section>
      <p className="adm-muted" style={{ fontSize: 13, marginTop: 16 }}>
        Отключённая программа пропадает из калькулятора и фильтров, но остаётся в базе.
      </p>
    </>
  )
}
