'use client'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { Icon } from './Icon'

export function Gallery({ images, alt, closeLabel }: { images: string[]; alt: string; closeLabel: string }) {
  const [i, setI] = useState<number | null>(null)
  const n = images.length

  useEffect(() => {
    if (i == null) return
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setI(null)
      if (e.key === 'ArrowRight') setI((x) => (x == null ? x : (x + 1) % n))
      if (e.key === 'ArrowLeft') setI((x) => (x == null ? x : (x - 1 + n) % n))
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [i, n])

  return (
    <>
      <div className="gallery">
        {images.slice(0, 4).map((src, k) => (
          <button key={src + k} type="button" onClick={() => setI(k)} aria-label={`${alt} — ${k + 1}/${n}`}>
            <Image src={src} alt="" fill sizes={k === 0 ? '(max-width: 700px) 84vw, 50vw' : '(max-width: 700px) 84vw, 25vw'} />
          </button>
        ))}
      </div>
      {i != null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={(e) => e.target === e.currentTarget && setI(null)}>
          <span className="lightbox__count">
            {i + 1} / {n}
          </span>
          <Image src={images[i]} alt={`${alt} — ${i + 1}`} width={1600} height={872} sizes="100vw" style={{ maxHeight: 'calc(100svh - 112px)', width: 'auto' }} />
          <button className="lightbox__close" onClick={() => setI(null)} aria-label={closeLabel} autoFocus>
            <Icon name="close" />
          </button>
          {n > 1 && (
            <>
              <button className="lightbox__nav lightbox__nav--prev" onClick={() => setI((i - 1 + n) % n)} aria-label="←">
                <Icon name="chevL" />
              </button>
              <button className="lightbox__nav lightbox__nav--next" onClick={() => setI((i + 1) % n)} aria-label="→">
                <Icon name="chevR" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  )
}
