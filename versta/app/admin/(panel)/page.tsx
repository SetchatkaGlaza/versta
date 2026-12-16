import type { Metadata } from 'next'
import Link from 'next/link'
import { getDashboard, getLeads, getPlotLog } from '@/lib/admin'
import { getVillages } from '@/lib/data'
import { fmtMln, fmtPrice, pl } from '@/lib/i18n'
import { formatPhone } from '@/lib/phone'
import { KIND_LABEL, STATUS_LABEL, ago } from '@/components/admin/labels'

export const metadata: Metadata = { title: 'Сводка' }
export const dynamic = 'force-dynamic'

const PLOT_ST: Record<string, string> = { free: 'свободен', reserved: 'бронь', sold: 'продан' }

export default function Dashboard() {
  const d = getDashboard()
  const villages = getVillages({ all: true })
  const fresh = getLeads({ limit: 200 }).filter((l) => l.status === 'new').slice(0, 6)
  const log = getPlotLog({ limit: 8 })
  // заявки за 14 дней, с пропусками дней
  const days = Array.from({ length: 14 }, (_, i) => {
    const dt = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10)
    return { day: dt, n: d.daily.find((x) => x.day === dt)?.n ?? 0 }
  })
  const max = Math.max(1, ...days.map((x) => x.n))
  const total = d.plots.free + d.plots.reserved + d.plots.sold

  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Сводка</h1>
          <p>Продажи по всем посёлкам и свежие заявки</p>
        </div>
      </header>

      <div className="adm-kpis">
        <Link href="/admin/leads" className="adm-kpi adm-kpi--accent">
          <span>Новые заявки</span>
          <b>{d.leads.fresh ?? 0}</b>
          <small>за 7 дней: {d.leads.week ?? 0}</small>
        </Link>
        <div className="adm-kpi">
          <span>Свободно участков</span>
          <b>{d.plots.free}</b>
          <small>
            из {total} · в брони {d.plots.reserved}
          </small>
        </div>
        <div className="adm-kpi">
          <span>Продано</span>
          <b>{fmtMln('ru', d.plots.soldSum)}</b>
          <small>
            {d.plots.sold} {pl('ru', d.plots.sold, ['участок', 'участка', 'участков'])}
          </small>
        </div>
        <div className="adm-kpi">
          <span>Сделки из заявок</span>
          <b>{d.leads.deals ?? 0}</b>
          <small>конверсия {d.leads.total ? Math.round(((d.leads.deals ?? 0) / d.leads.total) * 100) : 0}%</small>
        </div>
      </div>

      <div className="adm-grid2">
        <section className="adm-card">
          <h2>Заявки за 14 дней</h2>
          <div className="adm-bars" role="img" aria-label="Число заявок по дням">
            {days.map((x) => (
              <div key={x.day} title={`${x.day}: ${x.n}`}>
                <i style={{ height: `${(x.n / max) * 100}%` }} />
                <span>{Number(x.day.slice(8))}</span>
              </div>
            ))}
          </div>
          <div className="adm-chips">
            {d.byKind.map((k) => (
              <span key={k.kind} className="badge">
                {KIND_LABEL[k.kind] ?? k.kind}: {k.n}
              </span>
            ))}
          </div>
        </section>

        <section className="adm-card">
          <h2>Новые заявки</h2>
          {fresh.length ? (
            <ul className="adm-list">
              {fresh.map((l) => (
                <li key={l.id}>
                  <div>
                    <b>{l.name}</b> · <a href={`tel:${l.phone}`}>{formatPhone(l.phone)}</a>
                    <small>
                      {KIND_LABEL[l.kind]}
                      {l.village && ` · ${l.village}`}
                      {l.plotNum && `, № ${l.plotNum}`}
                      {l.house && ` · ${l.house}`}
                    </small>
                  </div>
                  <time>{ago(l.createdAt)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-muted">Все заявки разобраны 👍</p>
          )}
          <Link href="/admin/leads" className="adm-more">
            Все заявки →
          </Link>
        </section>
      </div>

      <section className="adm-card">
        <h2>Посёлки</h2>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Посёлок</th>
                <th>Продажи</th>
                <th className="r">Свободно</th>
                <th className="r">Бронь</th>
                <th className="r">Продано</th>
                <th className="r">Цена от</th>
              </tr>
            </thead>
            <tbody>
              {villages.map((v) => {
                const s = v.stats
                return (
                  <tr key={v.id}>
                    <td>
                      <Link href={`/admin/villages/${v.slug}`}>
                        <b>{v.name.ru}</b>
                      </Link>
                      {!v.published && <span className="badge" style={{ marginLeft: 8 }}>скрыт</span>}
                    </td>
                    <td style={{ minWidth: 160 }}>
                      <div className="adm-split" aria-label={`Продано ${Math.round((s.sold / s.total) * 100)}%`}>
                        <i className="sold" style={{ flex: s.sold }} />
                        <i className="reserved" style={{ flex: s.reserved }} />
                        <i className="free" style={{ flex: s.free }} />
                      </div>
                    </td>
                    <td className="r num">{s.free}</td>
                    <td className="r num">{s.reserved}</td>
                    <td className="r num">{s.sold}</td>
                    <td className="r num">{s.priceFrom ? fmtPrice('ru', s.priceFrom) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="adm-card">
        <h2>Журнал изменений</h2>
        {log.length ? (
          <ul className="adm-list">
            {log.map((r) => (
              <li key={r.id}>
                <div>
                  <Link href={`/admin/villages/${r.slug}?plot=${r.num}`}>
                    {r.village}, № {r.num}
                  </Link>
                  <small>
                    {r.field === 'status'
                      ? `статус: ${PLOT_ST[r.old]} → ${PLOT_ST[r.new]}`
                      : `цена: ${fmtPrice('ru', Number(r.old))} → ${fmtPrice('ru', Number(r.new))}`}
                  </small>
                </div>
                <time>{ago(r.at)}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="adm-muted">Изменений пока не было — здесь появятся смены статусов и цен участков.</p>
        )}
      </section>
      <p className="adm-muted" style={{ fontSize: 12 }}>
        {STATUS_LABEL.new}: заявки, которые ещё никто не взял в работу.
      </p>
    </>
  )
}
