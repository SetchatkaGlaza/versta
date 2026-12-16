'use client'
// Тур 360° на pannellum (56 КБ). Скрипт и панорамы грузятся только после клика по постеру.
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { getDict, type Lang } from '@/lib/i18n'
import type { Tour } from '@/lib/seed-data'

type Viewer = {
  loadScene: (id: string) => void
  getScene: () => string
  on: (ev: string, fn: (...a: unknown[]) => void) => void
  destroy: () => void
}
declare global {
  interface Window {
    pannellum?: { viewer: (el: HTMLElement, cfg: unknown) => Viewer }
  }
}

export function Tour360({ lang, tour, title }: { lang: Lang; tour: Tour; title: string }) {
  const t = getDict(lang).village
  const box = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const [started, setStarted] = useState(false)
  const [scene, setScene] = useState(tour.first)
  const first = tour.scenes.find((s) => s.id === tour.first) ?? tour.scenes[0]

  useEffect(() => {
    if (!started || !box.current) return
    let dead = false
    ;(async () => {
      await Promise.all([import('pannellum/build/pannellum.js' as string), import('pannellum/build/pannellum.css' as string)])
      if (dead || !box.current || !window.pannellum) return
      const scenes = Object.fromEntries(
        tour.scenes.map((s) => [
          s.id,
          {
            title: s.title[lang],
            type: 'equirectangular',
            panorama: s.img,
            preview: s.img.replace('.jpg', '-preview.jpg'),
            yaw: s.yaw ?? 0,
            hfov: 105,
            hotSpots: s.hotspots.map((h) => (h.to ? { pitch: h.pitch, yaw: h.yaw, type: 'scene', sceneId: h.to, text: h.text[lang] } : { pitch: h.pitch, yaw: h.yaw, type: 'info', text: h.text[lang] })),
          },
        ]),
      )
      viewer.current = window.pannellum.viewer(box.current, {
        default: { firstScene: tour.first, autoLoad: true, sceneFadeDuration: 900, autoRotate: -1.5, autoRotateInactivityDelay: 6000, compass: false, showFullscreenCtrl: true, showZoomCtrl: true, keyboardZoom: false, mouseZoom: 'fullscreenonly', strings: lang === 'ru' ? { loadingLabel: 'Загрузка…' } : undefined },
        scenes,
      })
      viewer.current.on('scenechange', (id) => setScene(String(id)))
    })()
    return () => {
      dead = true
      viewer.current?.destroy()
      viewer.current = null
    }
  }, [started, tour, lang])

  return (
    <div className="tour">
      {!started ? (
        <button type="button" className="tour__poster" onClick={() => setStarted(true)}>
          <Image src={first.img.replace('.jpg', '-preview.jpg')} alt="" fill sizes="(max-width: 1240px) 100vw, 1240px" />
          <span className="tour__play">
            <span>360°</span>
            <span>{t.tourStart}</span>
          </span>
        </button>
      ) : (
        <div ref={box} className="tour__view" />
      )}
      {started && tour.scenes.length > 1 && (
        <div className="tour__scenes" role="group" aria-label={t.tourScenes}>
          {tour.scenes.map((s) => (
            <button key={s.id} type="button" className="tour__scene" aria-pressed={s.id === scene} onClick={() => viewer.current?.loadScene(s.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img.replace('.jpg', '-preview.jpg')} alt="" />
              <span>{s.title[lang]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
