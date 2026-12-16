'use client'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { getDict, type Lang } from '@/lib/i18n'
import { Icon } from './Icon'
import { LeadForm, type LeadContext } from './LeadForm'

type Ctx = { open: (c: LeadContext) => void }
const LeadCtx = createContext<Ctx>({ open: () => {} })
export const useLead = () => useContext(LeadCtx)

export function LeadProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [ctx, setCtx] = useState<LeadContext | null>(null)
  const [n, setN] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLElement | null>(null)
  const t = getDict(lang)

  const open = useCallback((c: LeadContext) => {
    back.current = document.activeElement as HTMLElement
    setN((x) => x + 1)
    setCtx(c)
  }, [])
  const close = useCallback(() => {
    setCtx(null)
    back.current?.focus?.()
  }, [])

  useEffect(() => {
    if (!ctx) return
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'Tab' && box.current) {
        const f = box.current.querySelectorAll<HTMLElement>('button, input:not([type=hidden]):not([tabindex="-1"]), textarea, a[href]')
        if (!f.length) return
        const [first, last] = [f[0], f[f.length - 1]]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    requestAnimationFrame(() => box.current?.querySelector<HTMLInputElement>('input[name=name]')?.focus())
    return () => {
      document.documentElement.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [ctx, close])

  const titles: Record<LeadContext['kind'], [string, string]> = {
    callback: [t.form.callbackTitle, t.form.callbackLead],
    viewing: [t.village.formTitle, t.village.formLead],
    plot: [t.village.plotBook, t.village.formLead],
    mortgage: [t.mortgage.apply, t.mortgage.applyLead],
    house: [t.houses.order, t.home.housesLead],
  }

  return (
    <LeadCtx.Provider value={{ open }}>
      {children}
      {ctx && (
        <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div className="modal__box" ref={box} role="dialog" aria-modal="true" aria-labelledby="lead-modal-title">
            <button className="modal__close" onClick={close} aria-label={t.nav.close}>
              <Icon name="close" size={18} />
            </button>
            <span id="lead-modal-title" className="sr-only">
              {ctx.title ?? titles[ctx.kind][0]}
            </span>
            <LeadForm key={n} id="modal" lang={lang} onDone={close} ctx={{ title: titles[ctx.kind][0], lead: titles[ctx.kind][1], ...ctx }} />
          </div>
        </div>
      )}
    </LeadCtx.Provider>
  )
}

/** Кнопка, открывающая форму — для серверных компонентов. */
export function LeadButton({ ctx, className, children }: { ctx: LeadContext; className?: string; children: ReactNode }) {
  const { open } = useLead()
  return (
    <button type="button" className={className} onClick={() => open(ctx)}>
      {children}
    </button>
  )
}
