'use client'
// Карта посёлков на Leaflet. Тайлы OpenStreetMap (адрес можно заменить переменной NEXT_PUBLIC_TILES), Leaflet грузится только в браузере
// и только когда карта попала в экран — главная не платит за неё при первой загрузке.
import { useEffect, useRef, useState } from 'react'
import type * as L from 'leaflet'
import { fmtMln, getDict, pl, type Lang } from '@/lib/i18n'

export interface MapVillage {
  slug: string
  name: string
  lat: number
  lng: number
  priceFrom: number | null
  free: number
  cover: string
  km: number
  minutes: number
}

const VOLOGDA: [number, number] = [59.2205, 39.8915]
const TILES = process.env.NEXT_PUBLIC_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function VillagesMap({
  villages,
  lang,
  active,
  onSelect,
  single,
  className,
}: {
  villages: MapVillage[]
  lang: Lang
  active?: string | null
  onSelect?: (slug: string | null) => void
  single?: boolean // карта одного посёлка: метка + город, без попапов
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef(new Map<string, L.Marker>())
  const lib = useRef<typeof L | null>(null)
  const [ready, setReady] = useState(false)
  const t = getDict(lang)
  const onSel = useRef(onSelect)
  onSel.current = onSelect

  // ленивое создание карты
  useEffect(() => {
    const el = box.current
    if (!el) return
    let cancelled = false
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || map.current) return
        io.disconnect()
        const [Lmod] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
        if (cancelled) return
        const Lf = (Lmod as unknown as { default?: typeof L }).default ?? (Lmod as unknown as typeof L)
        lib.current = Lf
        const m = Lf.map(el, { zoomControl: false, scrollWheelZoom: false, attributionControl: true })
        Lf.control.zoom({ position: 'topright' }).addTo(m)
        m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
        Lf.tileLayer(TILES, {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(m)
        // колесо мыши — только после клика по карте, чтобы страница прокручивалась свободно
        m.on('click', () => m.scrollWheelZoom.enable())
        m.on('mouseout', () => m.scrollWheelZoom.disable())
        Lf.marker(VOLOGDA, {
          icon: Lf.divIcon({ className: 'map-pin map-pin--city', html: `<div class="map-pin__in">${lang === 'ru' ? 'Вологда' : 'Vologda'}</div>`, iconSize: [0, 0] }),
          interactive: false,
          keyboard: false,
        }).addTo(m)
        map.current = m
        setReady(true)
      },
      { rootMargin: '300px' },
    )
    io.observe(el)
    return () => {
      cancelled = true
      io.disconnect()
      map.current?.remove()
      map.current = null
      markers.current.clear()
    }
  }, [lang])

  // метки посёлков
  useEffect(() => {
    const m = map.current
    const Lf = lib.current
    if (!ready || !m || !Lf) return
    for (const mk of markers.current.values()) mk.remove()
    markers.current.clear()
    const pts: [number, number][] = [VOLOGDA]
    for (const v of villages) {
      const label = v.priceFrom ? `${t.common.from} ${fmtMln(lang, v.priceFrom)}` : v.name
      const icon = Lf.divIcon({
        className: `map-pin${active === v.slug ? ' map-pin--active' : ''}`,
        html: `<div class="map-pin__in"><i>${v.km}</i>${esc(single ? v.name : label)}</div>`,
        iconSize: [0, 0],
      })
      const mk = Lf.marker([v.lat, v.lng], { icon, title: v.name, riseOnHover: true, keyboard: true }).addTo(m)
      if (!single) {
        mk.bindPopup(
          `<img src="/_next/image?url=${encodeURIComponent(v.cover)}&w=640&q=75" alt="" loading="lazy">
           <div class="map-pop__b"><b>${esc(v.name)}</b>
           <span>${v.km} ${t.common.km} · ${v.minutes} ${t.common.minutes} ${t.common.km_from}</span>
           <span>${v.free} ${pl(lang, v.free, t.common.free)} ${pl(lang, v.free, t.common.plots)}${v.priceFrom ? ` · ${t.common.from} ${fmtMln(lang, v.priceFrom)}` : ''}</span>
           <a class="btn btn--sm" href="/${lang}/villages/${v.slug}">${t.common.more}</a></div>`,
          { className: 'map-pop', maxWidth: 260, minWidth: 260, autoPanPadding: [20, 20] },
        )
        mk.on('click', () => onSel.current?.(v.slug))
        mk.on('popupclose', () => onSel.current?.(null))
      }
      markers.current.set(v.slug, mk)
      pts.push([v.lat, v.lng])
    }
    if (single && villages[0]) m.fitBounds(Lf.latLngBounds(pts), { padding: [60, 60], maxZoom: 11 })
    else m.fitBounds(Lf.latLngBounds(pts), { paddingTopLeft: [40, 70], paddingBottomRight: [150, 50], maxZoom: 11 })
    // активный — следующим эффектом
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, villages, lang, single])

  // подсветка активного без пересоздания меток
  useEffect(() => {
    for (const [slug, mk] of markers.current) {
      const el = mk.getElement()
      el?.classList.toggle('map-pin--active', slug === active)
      if (slug === active) mk.setZIndexOffset(1000)
      else mk.setZIndexOffset(0)
    }
  }, [active, ready, villages])

  return <div ref={box} className={`map ${className ?? ''}`} role="region" aria-label={t.home.mapTitle} />
}
