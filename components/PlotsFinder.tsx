'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { applyPlotFilter, countActive, featureCounts, plotFilterQuery, priceBounds, type PlotFilter, type PlotSort } from '@/lib/filters'
import { fmtMln, fmtNum, fmtPrice, getDict, pl, streetName, type Lang } from '@/lib/i18n'
import { Icon } from './Icon'

export interface FinderPlot {
  id: number
  villageSlug: string
  num: number
  sotki: number
  price: number
  status: 'free' | 'reserved' | 'sold'
  features: string[]
  street: string
  w: number
  h: number
  /** контур, нормированный в 0..50 */
  d: string
}

const PAGE = 24
const FEATS = ['water', 'forest', 'corner', 'park'] as const
const SORTS: PlotSort[] = ['price', '-price', 'area', '-area', 'village']

export function PlotsFinder({
  lang,
  plots,
  villages,
  gasVillages,
  initial,
}: {
  lang: Lang
  plots: FinderPlot[]
  villages: { slug: string; name: string; free: number }[]
  gasVillages: string[]
  initial: PlotFilter
}) {
  const t = getDict(lang)
  const tp = t.plots
  const [f, setF] = useState<PlotFilter>(initial)
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(false)
  const gas = useMemo(() => new Set(gasVillages), [gasVillages])
  const names = useMemo(() => new Map(villages.map((v) => [v.slug, v.name])), [villages])
  const list = useMemo(() => applyPlotFilter(plots, f, gas), [plots, f, gas])
  const counts = useMemo(() => featureCounts(plots, f, gas), [plots, f, gas])
  const [lo, hi] = useMemo(() => priceBounds(plots), [plots])
  const active = countActive(f)

  useEffect(() => {
    const q = plotFilterQuery(f)
    history.replaceState(null, '', q ? `?${q}` : location.pathname)
    setShown(PAGE)
  }, [f])
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])

  const set = (patch: Partial<PlotFilter>) => setF((x) => ({ ...x, ...patch }))
  const toggle = <K extends 'village' | 'features'>(k: K, v: string) =>
    setF((x) => {
      const arr = x[k] as string[]
      return { ...x, [k]: arr.includes(v) ? arr.filter((y) => y !== v) : [...arr, v].sort() }
    })
  const reset = () => setF({ village: [], features: [], gas: false, all: false, sort: f.sort })
  const num = (v: string) => (v === '' ? undefined : Math.max(0, Number(v.replace(/\D/g, '')) || 0))

  return (
    <div className="plots-layout">
      <aside className="side" data-open={open} aria-label={t.villages.filters}>
        <div className="side__head">
          <h2>{t.villages.filters}</h2>
          {active > 0 && (
            <button type="button" className="linkbtn" onClick={reset}>
              {t.common.reset}
            </button>
          )}
          <button type="button" className="side__close" onClick={() => setOpen(false)} aria-label={t.nav.close}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <fieldset>
          <legend>{tp.village}</legend>
          {villages.map((v) => (
            <label key={v.slug} className="check">
              <input type="checkbox" checked={f.village.includes(v.slug)} onChange={() => toggle('village', v.slug)} />
              <span style={{ flex: 1 }}>{v.name}</span>
              <small className="muted">{v.free}</small>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>{tp.price}, ₽</legend>
          <div className="range">
            <input
              className="input"
              inputMode="numeric"
              placeholder={`${t.common.from} ${fmtMln(lang, lo)}`}
              aria-label={`${tp.price} ${t.common.from}`}
              defaultValue={f.priceMin ?? ''}
              onBlur={(e) => set({ priceMin: num(e.target.value) })}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
            <input
              className="input"
              inputMode="numeric"
              placeholder={`${t.common.to} ${fmtMln(lang, hi)}`}
              aria-label={`${tp.price} ${t.common.to}`}
              defaultValue={f.priceMax ?? ''}
              onBlur={(e) => set({ priceMax: num(e.target.value) })}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
          </div>
          <div className="chips">
            {[800_000, 1_000_000, 1_500_000].map((b) => (
              <button key={b} type="button" className="chip" aria-pressed={f.priceMax === b} onClick={() => set({ priceMax: f.priceMax === b ? undefined : b })}>
                {t.common.to} {fmtMln(lang, b)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{tp.area}</legend>
          <div className="chips">
            {(
              [
                [undefined, 10],
                [10, 12],
                [12, 15],
                [15, undefined],
              ] as const
            ).map(([a, b]) => {
              const on = f.sotkiMin === a && f.sotkiMax === b
              return (
                <button
                  key={`${a}-${b}`}
                  type="button"
                  className="chip"
                  aria-pressed={on}
                  onClick={() => set(on ? { sotkiMin: undefined, sotkiMax: undefined } : { sotkiMin: a, sotkiMax: b })}
                >
                  {a == null ? `${t.common.to} ${b}` : b == null ? `${t.common.from} ${a}` : `${a}–${b}`}
                </button>
              )
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>{tp.features}</legend>
          <div className="chips">
            {FEATS.map((x) => (
              <button key={x} type="button" className="chip" aria-pressed={f.features.includes(x)} onClick={() => toggle('features', x)} disabled={!counts[x] && !f.features.includes(x)}>
                {t.feature[x]} <small>{counts[x]}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <label className="check">
            <input type="checkbox" checked={f.gas} onChange={(e) => set({ gas: e.target.checked })} /> {tp.gas}
          </label>
          <label className="check">
            <input type="checkbox" checked={f.all} onChange={(e) => set({ all: e.target.checked })} /> {tp.showAll}
          </label>
        </fieldset>
        <div className="side__foot">
          <button type="button" className="btn btn--block" onClick={() => setOpen(false)}>
            {t.common.show} {list.length} {pl(lang, list.length, t.common.plots)}
          </button>
        </div>
      </aside>

      <div>
        <div className="results__bar">
          <div className="results__count" aria-live="polite">
            {t.common.found}: <b className="num">{list.length}</b> {pl(lang, list.length, t.common.plots)}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn btn--ghost btn--sm filters-open" onClick={() => setOpen(true)}>
              <Icon name="filter" /> {t.villages.filters}
              {active > 0 && <span className="badge badge--accent">{active}</span>}
            </button>
            <label className="sr-only" htmlFor="sort">
              {tp.sort}
            </label>
            <select id="sort" className="select" value={f.sort} onChange={(e) => set({ sort: e.target.value as PlotSort })}>
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {tp.sortOptions[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {list.length ? (
          <>
            <div className="pgrid">
              {list.slice(0, shown).map((p) => (
                <Link key={p.id} href={`/${lang}/villages/${p.villageSlug}?plot=${p.num}#plan`} className={`pitem pitem--${p.status}`}>
                  <div className="pitem__top">
                    <svg className="pitem__shape" viewBox="-2 -2 54 54" aria-hidden="true">
                      <path d={p.d} />
                    </svg>
                    <div className="pitem__title">
                      {t.village.plotTitle(p.num)}
                      <small>{names.get(p.villageSlug)}</small>
                    </div>
                  </div>
                  <div className="pitem__row">
                    <span className="pitem__price num">{p.status === 'sold' ? t.status.sold : fmtPrice(lang, p.price)}</span>
                    <span className={`badge badge--${p.status}`}>{t.status[p.status]}</span>
                  </div>
                  <div className="pitem__sub">
                    {fmtNum(lang, p.sotki)} {t.common.sotki} · {Math.round(p.w)}×{Math.round(p.h)} {lang === 'ru' ? 'м' : 'm'} · {streetName(lang, p.street)}
                    {p.status !== 'sold' && (
                      <>
                        <br />
                        {fmtNum(lang, Math.round(p.price / p.sotki / 1000))} {lang === 'ru' ? 'тыс. ₽/сот.' : 'K ₽/sotka'}
                      </>
                    )}
                  </div>
                  <div className="pitem__tags">
                    {p.features
                      .filter((x) => x !== 'house')
                      .map((x) => (
                        <span key={x} className="badge">
                          {t.feature[x as keyof typeof t.feature]}
                        </span>
                      ))}
                  </div>
                </Link>
              ))}
            </div>
            {shown < list.length && (
              <div style={{ textAlign: 'center', marginTop: 28 }}>
                <button type="button" className="btn btn--ghost" onClick={() => setShown((s) => s + PAGE)}>
                  {tp.more} ({list.length - shown})
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty">
            <p>{t.common.nothing}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={reset}>
              {t.common.reset}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

