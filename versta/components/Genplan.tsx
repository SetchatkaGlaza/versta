'use client'
// Интерактивный генплан: SVG в метрах, перетаскивание, зум (кнопки, Ctrl+колесо, два пальца),
// подсказка при наведении, карточка участка с расчётом платежа, фильтры, вид «списком».
// Выбранный участок пишется в адрес (?plot=12) — ссылкой можно поделиться.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Geometry, Plot } from '@/lib/data'
import type { ZoneType } from '@/lib/genplan'
import { annuity } from '@/lib/mortgage'
import { fmtMln, fmtNum, fmtPrice, getDict, streetName, type Lang } from '@/lib/i18n'
import { polyPath, smoothPath } from '@/lib/geo'
import { Icon } from './Icon'
import { useLead } from './LeadModal'

export type GenplanPlot = Pick<Plot, 'id' | 'num' | 'poly' | 'center' | 'sotki' | 'street' | 'features' | 'status' | 'price'>

interface Props {
  lang: Lang
  village: { slug: string; name: string }
  geometry: Geometry
  plots: GenplanPlot[]
  program: { code: string; rate: number; minDown: number; name: string }
}

type Status = GenplanPlot['status']
type View = { x: number; y: number; k: number }

const ZONE_FILL: Record<ZoneType, string> = {
  park: '#a9c99b',
  playground: '#b8d4a5',
  sport: '#9fc4ad',
  beach: '#ead7a4',
  shop: '#dcc4a6',
  entry: '#d6cebd',
  pond: '#a8cfe0',
}
const FEATURES = ['water', 'forest', 'corner', 'park'] as const
const YEARS = 20

export function Genplan({ lang, village, geometry: g, plots, program }: Props) {
  const t = getDict(lang)
  const tv = t.village
  const lead = useLead()
  const stage = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [hover, setHover] = useState<{ p: GenplanPlot; x: number; y: number } | null>(null)
  const [active, setActive] = useState<number | null>(null)
  const [statuses, setStatuses] = useState<Set<Status>>(new Set(['free', 'reserved', 'sold']))
  const [features, setFeatures] = useState<Set<string>>(new Set())
  const [mode, setMode] = useState<'plan' | 'list'>('plan')
  const [sheet, setSheet] = useState(false)

  const byNum = useMemo(() => new Map(plots.map((p) => [p.num, p])), [plots])
  const sel = active != null ? (byNum.get(active) ?? null) : null

  // ?plot=N из адреса при загрузке и при навигации назад
  useEffect(() => {
    const read = () => {
      const n = Number(new URLSearchParams(location.search).get('plot'))
      if (n && byNum.has(n)) {
        setActive(n)
        setSheet(true)
      }
    }
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [byNum])

  const select = useCallback((n: number | null, opts: { focus?: boolean } = {}) => {
    setActive(n)
    setSheet(n != null)
    const u = new URL(location.href)
    if (n == null) u.searchParams.delete('plot')
    else u.searchParams.set('plot', String(n))
    history.replaceState(null, '', u)
    if (n != null && opts.focus) {
      // показать участок в центре, если план приближен
      setView((v) => {
        if (v.k <= 1.01) return v
        const p = plots.find((q) => q.num === n)
        if (!p) return v
        return clampView({ k: v.k, x: g.w / 2 - p.center[0] * v.k, y: g.h / 2 - p.center[1] * v.k }, g.w, g.h)
      })
    }
  }, [plots, g.w, g.h])

  const visible = useCallback(
    (p: GenplanPlot) => statuses.has(p.status) && [...features].every((f) => p.features.includes(f as never)),
    [statuses, features],
  )

  // похожие свободные: близкая площадь, рядом на плане
  const similar = useMemo(() => {
    if (!sel) return []
    return plots
      .filter((p) => p.status === 'free' && p.num !== sel.num)
      .map((p) => ({ p, d: Math.hypot(p.center[0] - sel.center[0], p.center[1] - sel.center[1]) + Math.abs(p.sotki - sel.sotki) * 25 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 4)
      .map((x) => x.p)
  }, [sel, plots])
  const near = useMemo(() => new Set(sel && sel.status !== 'free' ? similar.map((p) => p.num) : []), [sel, similar])

  // --- зум и перетаскивание ---
  const toSvg = (cx: number, cy: number) => {
    const r = svg.current!.getBoundingClientRect()
    // viewBox сохраняет пропорции (meet): считаем масштаб и отступы
    const s = Math.min(r.width / g.w, r.height / g.h)
    const ox = (r.width - g.w * s) / 2
    const oy = (r.height - g.h * s) / 2
    return [(cx - r.left - ox) / s, (cy - r.top - oy) / s] as const
  }
  const zoomAt = useCallback(
    (factor: number, px?: number, py?: number) => {
      setView((v) => {
        const k = Math.min(5, Math.max(1, v.k * factor))
        const [ax, ay] = px != null && py != null ? [px, py] : [g.w / 2, g.h / 2]
        const x = ax - ((ax - v.x) / v.k) * k
        const y = ay - ((ay - v.y) / v.k) * k
        return clampView({ x, y, k }, g.w, g.h)
      })
    },
    [g.w, g.h],
  )

  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean; pinch?: { d: number; k: number; cx: number; cy: number; vx: number; vy: number } } | null>(null)

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ptrs.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }
    if (ptrs.current.size === 2 && drag.current) {
      const [a, b] = [...ptrs.current.values()]
      const [cx, cy] = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2)
      drag.current.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: view.k, cx, cy, vx: view.x, vy: view.y }
      drag.current.moved = true
    }
  }
  const onMove = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId) || !drag.current) return
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const d = drag.current
    if (d.pinch && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()]
      const k = Math.min(5, Math.max(1, (d.pinch.k * Math.hypot(a.x - b.x, a.y - b.y)) / d.pinch.d))
      const x = d.pinch.cx - ((d.pinch.cx - d.pinch.vx) / d.pinch.k) * k
      const y = d.pinch.cy - ((d.pinch.cy - d.pinch.vy) / d.pinch.k) * k
      setView(clampView({ x, y, k }, g.w, g.h))
      return
    }
    const r = svg.current!.getBoundingClientRect()
    const s = Math.min(r.width / g.w, r.height / g.h)
    const dx = (e.clientX - d.x) / s
    const dy = (e.clientY - d.y) / s
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) {
      d.moved = true
      ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    }
    if (d.moved && view.k > 1) {
      setHover(null)
      setView(clampView({ k: view.k, x: d.vx + dx, y: d.vy + dy }, g.w, g.h))
    }
  }
  const onUp = (e: React.PointerEvent) => {
    ptrs.current.delete(e.pointerId)
    if (ptrs.current.size === 0) {
      const d = drag.current
      drag.current = null
      if (d && !d.moved) {
        const el = (e.target as Element).closest('[data-num]')
        if (el) select(Number(el.getAttribute('data-num')))
      }
    }
  }

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const [x, y] = toSvg(e.clientX, e.clientY)
      zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, x, y)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomAt, mode])

  // Esc закрывает карточку, стрелки листают участки
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.modal')) return
      if (e.key === 'Escape' && active != null) select(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, select])

  const onHover = (e: React.PointerEvent, p: GenplanPlot) => {
    if (e.pointerType !== 'mouse' || drag.current?.moved) return
    const r = stage.current!.getBoundingClientRect()
    setHover({ p, x: e.clientX - r.left, y: e.clientY - r.top })
  }

  const main = g.roads.find((r) => r.main)
  const counts = useMemo(() => {
    const c = { free: 0, reserved: 0, sold: 0 }
    for (const p of plots) c[p.status]++
    return c
  }, [plots])
  const listPlots = useMemo(() => plots.filter(visible).sort((a, b) => (a.status === b.status ? a.num - b.num : a.status === 'free' ? -1 : b.status === 'free' ? 1 : 0)), [plots, visible])

  const toggleStatus = (s: Status) =>
    setStatuses((prev) => {
      const n = new Set(prev)
      if (n.has(s) && n.size > 1) n.delete(s)
      else n.add(s)
      return n
    })
  const toggleFeature = (f: string) =>
    setFeatures((prev) => {
      const n = new Set(prev)
      if (n.has(f)) n.delete(f)
      else n.add(f)
      return n
    })

  const monthly = (price: number) => Math.round(annuity(price * (1 - program.minDown / 100), program.rate, YEARS) / 100) * 100

  return (
    <div>
      <div className="gp-bar" role="toolbar" aria-label={tv.planFilterStatus}>
        {(['free', 'reserved', 'sold'] as const).map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={statuses.has(s)} onClick={() => toggleStatus(s)}>
            <span className="dot" style={{ color: `var(--${s})` }} />
            {t.status[s]} <small>{counts[s]}</small>
          </button>
        ))}
        <span className="gp-bar__sep" aria-hidden="true" />
        {FEATURES.filter((f) => plots.some((p) => p.features.includes(f))).map((f) => (
          <button key={f} type="button" className="chip" aria-pressed={features.has(f)} onClick={() => toggleFeature(f)}>
            {t.feature[f]}
          </button>
        ))}
        <span className="gp-bar__sep" aria-hidden="true" />
        <button type="button" className="chip" aria-pressed={mode === 'plan'} onClick={() => setMode('plan')}>
          <Icon name="map" size={15} /> {tv.planScheme}
        </button>
        <button type="button" className="chip" aria-pressed={mode === 'list'} onClick={() => setMode('list')}>
          <Icon name="list" size={15} /> {tv.planList}
        </button>
      </div>

      <div className="gp">
        {mode === 'plan' ? (
          <div>
            <div
              className="gp__stage"
              ref={stage}
              // без увеличения свайп прокручивает страницу; щипок и перетаскивание плана — наши
              style={{ ['--ar' as string]: String(g.w / g.h), touchAction: view.k > 1 ? 'none' : 'pan-y' }}
            >
              <svg
                ref={svg}
                className="gp__svg"
                viewBox={`0 0 ${g.w} ${g.h}`}
                role="img"
                aria-label={`${tv.planTitle}: ${village.name}`}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onPointerLeave={() => setHover(null)}
              >
                <defs>
                  <clipPath id="gp-clip">
                    <path d={smoothPath(g.boundary)} />
                  </clipPath>
                  <radialGradient id="gp-tree" cx="35%" cy="35%">
                    <stop offset="0" stopColor="#8fb27e" />
                    <stop offset="1" stopColor="#5f8a55" />
                  </radialGradient>
                </defs>
                <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
                  <rect width={g.w} height={g.h} fill="#e6e0cd" />
                  {g.water && <path d={smoothPath(g.water)} fill="#a8cfe0" stroke="#8dbcd1" strokeWidth={1} />}
                  <path d={smoothPath(g.boundary)} fill="#f4efe2" stroke="#cbbf9f" strokeWidth={1.2} strokeDasharray="4 3" />
                  <g clipPath="url(#gp-clip)">
                    {g.roads.map((r, i) => (
                      <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.main ? '#d4cdbb' : '#e2dccb'} />
                    ))}
                  </g>
                  {g.zones.map((z, i) => (
                    <g key={i} className="gp-zone">
                      <path d={polyPath(z.poly)} fill={ZONE_FILL[z.type]} stroke="#fff" strokeWidth={0.9} />
                      <ZoneLabel z={z} label={t.zone[z.type]} />
                    </g>
                  ))}
                  {g.trees.map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r={2.6 + ((i * 7) % 5) * 0.35} fill="url(#gp-tree)" opacity={0.92} />
                  ))}
                  {main &&
                    g.streetLabels.map((s, i) => (
                      <text key={i} className="gp-street" x={main.x - 6} y={s.y} textAnchor="end" dominantBaseline="central">
                        {streetName(lang, s.text)}
                      </text>
                    ))}
                  {plots.map((p) => {
                    const dim = !visible(p)
                    const cls = `gp-plot gp-plot--${p.status}${dim ? ' gp-plot--dim' : ''}${p.num === active ? ' gp-plot--active' : ''}${near.has(p.num) ? ' gp-plot--near' : ''}`
                    return (
                      <path
                        key={p.id}
                        d={polyPath(p.poly)}
                        className={cls}
                        data-num={p.num}
                        onPointerEnter={(e) => onHover(e, p)}
                        onPointerMove={(e) => onHover(e, p)}
                        onPointerLeave={() => setHover(null)}
                      />
                    )
                  })}
                  {plots.map((p) =>
                    p.features.includes('house') ? (
                      <rect key={`h${p.id}`} className="gp-house" x={p.center[0] - 6} y={p.center[1] - 10} width={12} height={9} rx={1} />
                    ) : null,
                  )}
                  {plots.map((p) => (
                    <text
                      key={`n${p.id}`}
                      className={`gp-num${p.status === 'sold' ? ' gp-num--sold' : ''}`}
                      x={p.center[0]}
                      y={p.center[1] + (p.features.includes('house') ? 5 : 0)}
                      opacity={visible(p) ? 1 : 0.35}
                    >
                      {p.num}
                    </text>
                  ))}
                  <g transform={`translate(${g.entrance[0]} ${g.entrance[1]})`}>
                    <rect x={-22} y={-7} width={44} height={14} rx={7} fill="#22412e" />
                    <text y={0.5} textAnchor="middle" dominantBaseline="central" fill="#fff" style={{ font: '700 7px var(--sans)', letterSpacing: '0.06em' }}>
                      {tv.planEntrance.toUpperCase()}
                    </text>
                  </g>
                </g>
              </svg>

              {hover && (
                <div className="gp-tip" style={{ left: hover.x, top: hover.y }}>
                  <b>№ {hover.p.num}</b> · {fmtNum(lang, hover.p.sotki)} {t.common.sotki} · {t.status[hover.p.status]}
                  <br />
                  {hover.p.status === 'sold' ? streetName(lang, hover.p.street) : fmtPrice(lang, hover.p.price)}
                </div>
              )}

              <div className="gp-tools">
                <button type="button" onClick={() => zoomAt(1.4)} aria-label={tv.planZoomIn} title={tv.planZoomIn}>
                  <Icon name="plus" />
                </button>
                <button type="button" onClick={() => zoomAt(1 / 1.4)} aria-label={tv.planZoomOut} title={tv.planZoomOut}>
                  <Icon name="minus" />
                </button>
                <button type="button" onClick={() => setView({ x: 0, y: 0, k: 1 })} aria-label={tv.planReset} title={tv.planReset}>
                  <Icon name="expand" />
                </button>
              </div>
              <div className="gp-legend" aria-hidden="true">
                <span>
                  <i style={{ background: '#9ccc95' }} />
                  {t.status.free}
                </span>
                <span>
                  <i style={{ background: '#f0c86e' }} />
                  {t.status.reserved}
                </span>
                <span>
                  <i style={{ background: '#d5cebf' }} />
                  {t.status.sold}
                </span>
                <span>
                  <i style={{ background: '#fff', border: '1px solid #8a8171' }} />
                  {t.feature.house}
                </span>
              </div>
            </div>
            <p className="gp-hint">{tv.planHint}</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="plist">
              <thead>
                <tr>
                  <th>{t.plots.columns.num}</th>
                  <th>{t.plots.columns.street}</th>
                  <th className="r">{t.plots.columns.area}</th>
                  <th>{t.plots.columns.features}</th>
                  <th className="r">{t.plots.columns.price}</th>
                  <th>{t.plots.columns.status}</th>
                </tr>
              </thead>
              <tbody>
                {listPlots.map((p) => (
                  <tr key={p.id} onClick={() => select(p.num)} aria-selected={p.num === active} style={p.num === active ? { background: 'var(--green-3)' } : undefined}>
                    <td>
                      <button type="button" className="linkbtn" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 700 }} onClick={() => select(p.num)}>
                        {p.num}
                      </button>
                    </td>
                    <td>{streetName(lang, p.street)}</td>
                    <td className="r num">
                      {fmtNum(lang, p.sotki)} {t.common.sotki}
                    </td>
                    <td>
                      <div className="chips" style={{ gap: 4 }}>
                        {p.features
                          .filter((f) => f !== 'house')
                          .map((f) => (
                            <span key={f} className="badge">
                              {t.feature[f]}
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="r num">{p.status === 'sold' ? '—' : fmtPrice(lang, p.price)}</td>
                    <td>
                      <span className={`badge badge--${p.status}`}>{t.status[p.status]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <aside className="pcard" data-open={sheet && !!sel} aria-live="polite" aria-label={sel ? tv.plotTitle(sel.num) : tv.planTitle}>
          {sel ? (
            <>
              <div className="pcard__head">
                <div>
                  <span className={`badge badge--${sel.status}`}>
                    <span className="dot" />
                    {t.status[sel.status]}
                  </span>
                  <h3 style={{ marginTop: 8 }}>{tv.plotTitle(sel.num)}</h3>
                </div>
                <button type="button" className="pcard__close" onClick={() => select(null)} aria-label={t.nav.close}>
                  <Icon name="close" size={18} />
                </button>
              </div>
              <dl>
                <div>
                  <dt>{tv.plotArea}</dt>
                  <dd>
                    {fmtNum(lang, sel.sotki)} {t.common.sotki}
                  </dd>
                </div>
                <div>
                  <dt>{tv.plotStreet}</dt>
                  <dd>{streetName(lang, sel.street)}</dd>
                </div>
              </dl>
              {sel.features.filter((f) => f !== 'house').length > 0 && (
                <div className="chips" style={{ gap: 6 }}>
                  {sel.features
                    .filter((f) => f !== 'house')
                    .map((f) => (
                      <span key={f} className="badge">
                        {t.feature[f]}
                      </span>
                    ))}
                </div>
              )}
              {sel.status !== 'sold' ? (
                <>
                  <div>
                    <div className="pcard__price num">{fmtPrice(lang, sel.price)}</div>
                    <div className="muted" style={{ fontSize: 14 }}>
                      {fmtPrice(lang, Math.round(sel.price / sel.sotki / 1000) * 1000)} {tv.plotPerSotka}
                    </div>
                  </div>
                  <div className="pcard__monthly">
                    {tv.plotMonthly} · {program.name}
                    <b className="num">
                      {fmtPrice(lang, monthly(sel.price))}
                      {lang === 'ru' ? '/мес' : '/mo'}
                    </b>
                    <span className="muted">{tv.plotMonthlyNote(program.rate, program.minDown, YEARS)}</span>
                  </div>
                  {sel.status === 'reserved' && <p className="muted" style={{ fontSize: 14 }}>{tv.plotReservedNote}</p>}
                  <div className="pcard__actions">
                    <button
                      type="button"
                      className="btn btn--accent btn--block"
                      onClick={() =>
                        lead.open({
                          kind: 'plot',
                          village: village.slug,
                          plot: sel.num,
                          label: t.form.plotLabel(sel.num, village.name) + ` · ${fmtMln(lang, sel.price)}`,
                          title: sel.status === 'reserved' ? tv.plotWaitlist : tv.plotBook,
                        })
                      }
                    >
                      {sel.status === 'reserved' ? tv.plotWaitlist : tv.plotBook}
                    </button>
                    <a className="btn btn--ghost btn--block" href={`/${lang}/mortgage?price=${sel.price}&program=${program.code}&village=${village.slug}&plot=${sel.num}`}>
                      <Icon name="calc" /> {tv.plotMortgageLink}
                    </a>
                  </div>
                </>
              ) : (
                <p className="muted">{tv.plotSoldNote}</p>
              )}
              {similar.length > 0 && (
                <div>
                  <div className="label" style={{ marginBottom: 8 }}>
                    {tv.plotSimilar}
                  </div>
                  <div className="pcard__near">
                    {similar.map((p) => (
                      <button key={p.id} type="button" className="chip" onClick={() => select(p.num, { focus: true })}>
                        № {p.num} · {fmtNum(lang, p.sotki)} {t.common.sotki} · {fmtMln(lang, p.price)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="pcard__empty">
              <Icon name="cursor" />
              <h3 style={{ color: 'var(--ink)' }}>{tv.planTitle}</h3>
              <p>{tv.planLead}</p>
              <div className="chips">
                <span className="badge badge--free">
                  {counts.free} {t.status.free.toLowerCase()}
                </span>
                <span className="badge badge--reserved">
                  {counts.reserved} {t.status.reserved.toLowerCase()}
                </span>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function clampView(v: View, w: number, h: number): View {
  const minX = w - w * v.k
  const minY = h - h * v.k
  return { k: v.k, x: Math.min(0, Math.max(minX, v.x)), y: Math.min(0, Math.max(minY, v.y)) }
}

/** Подпись зоны: если не помещается по ширине — мельче, если совсем узкая — вертикально. */
function ZoneLabel({ z, label }: { z: Geometry['zones'][number]; label: string }) {
  const xs = z.poly.map((p) => p[0])
  const ys = z.poly.map((p) => p[1])
  const w = Math.max(...xs) - Math.min(...xs)
  const h = Math.max(...ys) - Math.min(...ys)
  const need = label.length * 5.6 + 6
  const vertical = need > w && h > w * 1.3
  const fit = Math.min(1, (vertical ? h : w) / need)
  return (
    <text
      className="gp-zone__label"
      x={z.center[0]}
      y={z.center[1]}
      transform={vertical ? `rotate(-90 ${z.center[0]} ${z.center[1]})` : undefined}
      style={{ fontSize: `${(8.5 * Math.max(0.62, fit)).toFixed(2)}px` }}
    >
      {label}
    </text>
  )
}
