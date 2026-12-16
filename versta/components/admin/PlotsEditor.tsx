'use client'
import { useEffect, useMemo, useState, useTransition } from 'react'
import { reprice, savePlot } from '@/app/admin/actions'
import type { LogRow } from '@/lib/admin'
import { polyPath, smoothPath, type Pt } from '@/lib/geo'
import type { Status } from '@/lib/genplan'
import { fmtNum, fmtPrice } from '@/lib/i18n'
import { ago } from './labels'
import { useToast } from './Toast'

interface P {
  id: number
  num: number
  poly: Pt[]
  center: Pt
  sotki: number
  price: number
  status: Status
  street: string
  features: string[]
}
interface G {
  w: number
  h: number
  boundary: Pt[]
  water: Pt[] | null
  roads: { x: number; y: number; w: number; h: number; main?: boolean }[]
  zones: Pt[][]
}

const ST: Record<Status, string> = { free: 'Свободен', reserved: 'Бронь', sold: 'Продан' }
const FILL: Record<Status, string> = { free: '#9fcf98', reserved: '#f1c56b', sold: '#cfc8b8' }
const FEAT: Record<string, string> = { water: 'у воды', forest: 'у леса', corner: 'угловой', park: 'у парка', house: 'дом построен' }

export function PlotsEditor({ villageId, geometry: g, plots: initial, log: initialLog, initialPlot }: { villageId: number; geometry: G; plots: P[]; log: LogRow[]; initialPlot: number | null }) {
  const [plots, setPlots] = useState(initial)
  const [log, setLog] = useState(initialLog)
  const [sel, setSel] = useState<number[]>(() => {
    const p = initial.find((x) => x.num === initialPlot)
    return p ? [p.id] : []
  })
  const [filter, setFilter] = useState<Status | ''>('')
  const [price, setPrice] = useState('')
  const [pct, setPct] = useState('5')
  const [pending, start] = useTransition()
  const toast = useToast()

  useEffect(() => setPlots(initial), [initial])
  useEffect(() => setLog(initialLog), [initialLog])

  const one = sel.length === 1 ? plots.find((p) => p.id === sel[0]) ?? null : null
  useEffect(() => setPrice(one ? String(one.price) : ''), [one?.id, one?.price]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => plots.filter((p) => !filter || p.status === filter), [plots, filter])
  const counts = useMemo(() => ({ free: 0, reserved: 0, sold: 0, ...Object.fromEntries((['free', 'reserved', 'sold'] as Status[]).map((s) => [s, plots.filter((p) => p.status === s).length])) }), [plots])

  const pick = (id: number, add: boolean) => setSel((s) => (add ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : s.length === 1 && s[0] === id ? [] : [id]))

  const apply = (patch: { status?: Status; price?: number }) => {
    const ids = [...sel]
    if (!ids.length) return
    start(async () => {
      let changed = 0
      for (const id of ids) {
        const r = await savePlot(id, patch)
        if (!r.ok) return toast(r)
        if (r.msg === 'Сохранено') changed++
      }
      setPlots((ps) => ps.map((p) => (ids.includes(p.id) ? { ...p, ...patch } : p)))
      toast(changed ? (ids.length > 1 ? `Обновлено участков: ${changed}` : 'Сохранено') : 'Без изменений')
    })
  }

  return (
    <section className="adm-card pe">
      <div className="pe__map">
        <div className="pe__tools">
          <div className="adm-seg" role="group" aria-label="Фильтр по статусу">
            <button aria-pressed={!filter} onClick={() => setFilter('')}>
              Все {plots.length}
            </button>
            {(['free', 'reserved', 'sold'] as Status[]).map((s) => (
              <button key={s} aria-pressed={filter === s} onClick={() => setFilter(filter === s ? '' : s)}>
                <span className={`dot ${s}`} /> {ST[s]} {counts[s]}
              </button>
            ))}
          </div>
          <span className="adm-muted pe__hint">Shift + клик — выбрать несколько</span>
        </div>
        <svg viewBox={`-10 -10 ${g.w + 20} ${g.h + 20}`} className="pe__svg" role="group" aria-label="Генплан">
          <defs>
            <clipPath id="pe-clip">
              <path d={smoothPath(g.boundary)} />
            </clipPath>
          </defs>
          {g.water && <path d={smoothPath(g.water)} fill="#cfe4ec" />}
          <path d={smoothPath(g.boundary)} fill="#f4efe2" stroke="#cbbf9f" strokeDasharray="4 3" />
          <g clipPath="url(#pe-clip)">
            {g.roads.map((r, i) => (
              <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.main ? '#d9d2c1' : '#e6e0d1'} />
            ))}
          </g>
          {g.zones.map((z, i) => (
            <path key={i} d={polyPath(z)} fill="#dfe8d4" />
          ))}
          {plots.map((p) => {
            const on = sel.includes(p.id)
            const dim = filter && p.status !== filter
            return (
              <g
                key={p.id}
                className="pe__plot"
                data-on={on || undefined}
                opacity={dim ? 0.28 : 1}
                onClick={(e) => pick(p.id, e.shiftKey || e.metaKey || e.ctrlKey)}
                role="button"
                tabIndex={dim ? -1 : 0}
                aria-pressed={on}
                aria-label={`Участок ${p.num}, ${ST[p.status]}, ${fmtPrice('ru', p.price)}`}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick(p.id, e.shiftKey))}
              >
                <path d={polyPath(p.poly)} fill={FILL[p.status]} stroke={on ? '#18231c' : '#fff'} strokeWidth={on ? 2.4 : 1} />
                <text x={p.center[0]} y={p.center[1] + 3.4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#18231c">
                  {p.num}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="pe__side">
        {sel.length === 0 && (
          <div className="pe__empty">
            <h3>Выберите участок</h3>
            <p className="adm-muted">Кликните по участку на плане или в таблице ниже. Чтобы изменить сразу несколько — зажмите Shift.</p>
            <div className="pe__bulk">
              <h4>Переоценка свободных</h4>
              <div className="pe__row">
                <input className="input" type="number" step="1" min={-50} max={100} value={pct} onChange={(e) => setPct(e.target.value)} aria-label="Процент" />
                <span>%</span>
                <button
                  className="btn btn--sm btn--ghost"
                  disabled={pending || !Number(pct)}
                  onClick={() => {
                    if (!confirm(`Изменить цену всех свободных участков (${counts.free}) на ${pct}%?`)) return
                    start(async () => toast(await reprice(villageId, Number(pct))))
                  }}
                >
                  Применить
                </button>
              </div>
              <p className="adm-muted" style={{ fontSize: 12 }}>
                Цены округляются до 10 000 ₽, каждое изменение попадает в журнал.
              </p>
            </div>
          </div>
        )}
        {one && (
          <div className="pe__card">
            <div className="pe__title">
              <h3>Участок № {one.num}</h3>
              <span className={`badge badge--${one.status}`}>{ST[one.status]}</span>
            </div>
            <p className="adm-muted">
              {fmtNum('ru', one.sotki)} сот. · ул. {one.street}
              {one.features.length > 0 && ` · ${one.features.map((f) => FEAT[f] ?? f).join(', ')}`}
            </p>
            <div className="field">
              <span>Статус</span>
              <div className="adm-seg adm-seg--full">
                {(['free', 'reserved', 'sold'] as Status[]).map((s) => (
                  <button key={s} aria-pressed={one.status === s} disabled={pending} onClick={() => apply({ status: s })}>
                    <span className={`dot ${s}`} /> {ST[s]}
                  </button>
                ))}
              </div>
            </div>
            <form
              className="field"
              onSubmit={(e) => {
                e.preventDefault()
                apply({ price: Number(price.replace(/\D/g, '')) })
              }}
            >
              <label htmlFor="pe-price">Цена, ₽</label>
              <div className="pe__row">
                <input id="pe-price" className="input" inputMode="numeric" value={price ? fmtNum('ru', Number(price.replace(/\D/g, ''))) : ''} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
                <button className="btn btn--sm" disabled={pending || Number(price) === one.price}>
                  Сохранить
                </button>
              </div>
              <small className="adm-muted">{fmtNum('ru', Math.round(Number(price) / one.sotki / 1000))} тыс. ₽ за сотку</small>
            </form>
            <PlotHistory rows={log.filter((l) => l.num === one.num)} />
          </div>
        )}
        {sel.length > 1 && (
          <div className="pe__card">
            <h3>Выбрано участков: {sel.length}</h3>
            <p className="adm-muted">№ {plots.filter((p) => sel.includes(p.id)).map((p) => p.num).sort((a, b) => a - b).join(', ')}</p>
            <div className="field">
              <span>Перевести в статус</span>
              <div className="adm-seg adm-seg--full">
                {(['free', 'reserved', 'sold'] as Status[]).map((s) => (
                  <button key={s} disabled={pending} onClick={() => apply({ status: s })}>
                    <span className={`dot ${s}`} /> {ST[s]}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn btn--ghost btn--sm" onClick={() => setSel([])}>
              Снять выделение
            </button>
          </div>
        )}
      </div>

      <div className="pe__table adm-table-wrap">
        <table className="adm-table adm-table--compact">
          <thead>
            <tr>
              <th>№</th>
              <th>Улица</th>
              <th className="r">Соток</th>
              <th className="r">Цена</th>
              <th>Статус</th>
              <th>Особенности</th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} data-on={sel.includes(p.id) || undefined} onClick={(e) => pick(p.id, e.shiftKey)} style={{ cursor: 'pointer' }}>
                <td className="num">
                  <b>{p.num}</b>
                </td>
                <td>{p.street}</td>
                <td className="r num">{fmtNum('ru', p.sotki)}</td>
                <td className="r num">{fmtPrice('ru', p.price)}</td>
                <td>
                  <span className={`badge badge--${p.status}`}>{ST[p.status]}</span>
                </td>
                <td className="adm-muted">{p.features.map((f) => FEAT[f] ?? f).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function PlotHistory({ rows }: { rows: LogRow[] }) {
  if (!rows.length) return <p className="adm-muted" style={{ fontSize: 13 }}>История изменений пуста.</p>
  return (
    <div>
      <h4 style={{ margin: '4px 0 8px', fontSize: 13 }}>История</h4>
      <ul className="adm-list adm-list--small">
        {rows.slice(0, 6).map((r) => (
          <li key={r.id}>
            <span>
              {r.field === 'status' ? `${ST[r.old as Status]} → ${ST[r.new as Status]}` : `${fmtPrice('ru', Number(r.old))} → ${fmtPrice('ru', Number(r.new))}`}
            </span>
            <time>{ago(r.at)}</time>
          </li>
        ))}
      </ul>
    </div>
  )
}
