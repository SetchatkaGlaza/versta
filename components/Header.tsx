'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon, Logo } from './Icon'
import { useLead } from './LeadModal'
import type { Lang } from '@/lib/i18n'

interface Props {
  lang: Lang
  t: { villages: string; plots: string; houses: string; mortgage: string; call: string; menu: string; close: string }
  phone: string
  phoneHref: string
  brand: string
}

export function Header({ lang, t, phone, phoneHref, brand }: Props) {
  const path = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const lead = useLead()
  // на главной и странице посёлка шапка лежит поверх фото
  const over = /^\/(ru|en)(\/villages\/[^/]+)?\/?$/.test(path)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])

  const links = [
    ['/villages', t.villages],
    ['/plots', t.plots],
    ['/houses', t.houses],
    ['/mortgage', t.mortgage],
  ] as const
  const other = lang === 'ru' ? 'en' : 'ru'
  const switchTo = (l: Lang) => path.replace(/^\/(ru|en)/, `/${l}`)
  const current = (p: string) => path === `/${lang}${p}` || path.startsWith(`/${lang}${p}/`)

  return (
    <header className={`header${over ? ' header--over' : ''}`} data-scrolled={scrolled || !over}>
      <div className="wrap header__in">
        <Link href={`/${lang}`} className="logo" aria-label={brand}>
          <Logo />
          {brand}
        </Link>
        <nav className="nav" aria-label="Main">
          {links.map(([p, label]) => (
            <Link key={p} href={`/${lang}${p}`} aria-current={current(p) ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <a className="header__tel" href={phoneHref}>
          {phone}
        </a>
        <div className="lang" role="group" aria-label="Language">
          {(['ru', 'en'] as const).map((l) => (
            <a key={l} href={switchTo(l)} hrefLang={l} aria-current={l === lang} onClick={() => (document.cookie = `lang=${l};path=/;max-age=31536000`)}>
              <span>{l.toUpperCase()}</span>
            </a>
          ))}
        </div>
        <button className="btn btn--accent btn--sm header__cta" onClick={() => lead.open({ kind: 'callback' })}>
          {t.call}
        </button>
        <button className="burger" aria-label={t.menu} aria-expanded={open} onClick={() => setOpen(true)}>
          <Icon name="menu" />
        </button>
      </div>
      {open && (
        <div className="drawer" role="dialog" aria-modal="true" aria-label={t.menu}>
          <div className="drawer__top">
            <Link href={`/${lang}`} className="logo">
              <Logo />
              {brand}
            </Link>
            <button className="burger" style={{ display: 'inline-flex', margin: 0 }} aria-label={t.close} onClick={() => setOpen(false)}>
              <Icon name="close" />
            </button>
          </div>
          <nav>
            {links.map(([p, label]) => (
              <Link key={p} href={`/${lang}${p}`}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="drawer__foot">
            <a className="btn btn--ghost btn--block" href={phoneHref}>
              <Icon name="phone" /> {phone}
            </a>
            <button
              className="btn btn--accent btn--block"
              onClick={() => {
                setOpen(false)
                lead.open({ kind: 'callback' })
              }}
            >
              {t.call}
            </button>
            <a className="btn btn--ghost btn--block" href={switchTo(other)} hrefLang={other} onClick={() => (document.cookie = `lang=${other};path=/;max-age=31536000`)}>
              {other === 'en' ? 'English version' : 'Русская версия'}
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
