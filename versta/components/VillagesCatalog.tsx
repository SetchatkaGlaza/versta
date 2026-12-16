'use client'
import { useEffect, useMemo, useState } from 'react'
import { applyVillageFilter, type VillageFilter } from '@/lib/filters'
import { fmtMln, getDict, pl, type Lang } from '@/lib/i18n'
import { VillageCard, type VillageCardData } from './VillageCard'
import { VillagesMap } from './VillagesMap'
import { Icon } from './Icon'

const DIRS = ['north', 'east', 'west', 'south'] as const
const KMS = [10, 15, 35]
const BUDGETS = [700_000, 1_000_000, 1_200_000]

function toQuery(f: VillageFilter) {
  const q = new URLSearchParams()
  if (f.direction.length) q.set('dir', f.direction.join(','))
  if (f.kmMax) q.set('km', String(f.kmMax))
  if (f.priceMax) q.set('price_max', String(f.priceMax))
  if (f.gas) q.set('gas', '1')
  if (f.water) q.set('water', '1')
  if (f.program) q.set('program', f.program)
  return q.toString().replace(/%2C/g, ',')
}

export function VillagesCatalog({
  lang,
  villages,
  initial,
  programs,
}: {
  lang: Lang
  villages: VillageCardData[]
  initial: VillageFilter
  programs: { code: string; name: string }[]
}) {
  const t = getDict(lang)
  const tv = t.villages
  const [f, setF] = useState<VillageFilter>(initial)
  const [active, setActive] = useState<string | null>(null)
  const [view, setView] = useState<'list' | 'map'>('list')
  const list = useMemo(() => applyVillageFilter(villages, f), [villages, f])

  useEffect(() => {
    const q = toQuery(f)
    history.replaceState(null, '', q ? `?${q}` : location.pathname)
  }, [f])

  useEffect(() => {
    if (!active) return
    document.querySelector(`.vcard[data-slug="${active}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [active])

  const mapData = useMemo(
    () =>
      list.map((v) => ({
        slug: v.slug,
        name: v.name[lang],
        lat: v.lat,
        lng: v.lng,
        priceFrom: v.stats.priceFrom,
        free: v.stats.free,
        cover: v.cover,
        km: v.km,
        minutes: v.minutes,
      })),
    [list, lang],
  )
  const toggleDir = (d: string) => setF((x) => ({ ...x, direction: x.direction.includes(d) ? x.direction.filter((y) => y !== d) : [...x.direction, d].sort() }))
  const empty = !f.direction.length && !f.kmMax && !f.priceMax && !f.gas && !f.water && !f.program

  return (
    <>
      <div className="filterbar" role="search">
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 6 }}>
            {tv.direction}
          </legend>
          <div className="chips">
            {DIRS.map((d) => (
              <button key={d} type="button" className="chip" aria-pressed={f.direction.includes(d)} onClick={() => toggleDir(d)}>
                {t.direction[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span>{tv.distance}</span>
          <select className="select" value={f.kmMax ?? ''} onChange={(e) => setF({ ...f, kmMax: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">{t.common.all}</option>
            {KMS.map((k) => (
              <option key={k} value={k}>
                {tv.upTo(k)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{tv.budget}</span>
          <select className="select" value={f.priceMax ?? ''} onChange={(e) => setF({ ...f, priceMax: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">{t.common.all}</option>
            {BUDGETS.map((b) => (
              <option key={b} value={b}>
                {fmtMln(lang, b)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{tv.program}</span>
          <select className="select" value={f.program ?? ''} onChange={(e) => setF({ ...f, program: e.target.value || undefined })}>
            <option value="">{tv.anyProgram}</option>
            {programs.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div style={{ display: 'grid', gap: 2 }}>
          <label className="check">
            <input type="checkbox" checked={f.gas} onChange={(e) => setF({ ...f, gas: e.target.checked })} /> {tv.gas}
          </label>
          <label className="check">
            <input type="checkbox" checked={f.water} onChange={(e) => setF({ ...f, water: e.target.checked })} /> {tv.water}
          </label>
        </div>
        <div className="filterbar__count" aria-live="polite">
          {t.common.found}: <b>{list.length}</b> {pl(lang, list.length, tv.count)}
          {!empty && (
            <>
              {' · '}
              <button type="button" className="linkbtn" onClick={() => setF({ direction: [], gas: false, water: false })}>
                {t.common.reset}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="catalog" data-view={view}>
        <div className="catalog__list">
          {list.length ? (
            <div className="vgrid">
              {list.map((v, i) => (
                <div key={v.slug} style={{ display: 'grid' }} onMouseEnter={() => setActive(v.slug)} onMouseLeave={() => setActive(null)}>
                  <VillageCard v={v} lang={lang} eager={i < 2} active={active === v.slug} />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              <p>{t.common.nothing}</p>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setF({ direction: [], gas: false, water: false })}>
                {t.common.reset}
              </button>
            </div>
          )}
        </div>
        <div className="catalog__map">
          <VillagesMap lang={lang} villages={mapData} active={active} onSelect={setActive} />
        </div>
        <div className="viewtoggle" role="group">
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
            <Icon name="list" /> {tv.list}
          </button>
          <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
            <Icon name="map" /> {tv.map}
          </button>
        </div>
      </div>
    </>
  )
}
