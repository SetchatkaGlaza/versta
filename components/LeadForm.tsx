'use client'
import { useActionState, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { submitLead, type LeadState } from '@/app/actions'
import { getDict, type Lang } from '@/lib/i18n'
import { Icon } from './Icon'

export interface LeadContext {
  kind: 'viewing' | 'plot' | 'mortgage' | 'callback' | 'house'
  village?: string
  plot?: number
  house?: string
  payload?: Record<string, unknown>
  label?: string // строка-контекст над формой: «Участок № 12, Кубенский берег»
  title?: string
  lead?: string
  cta?: string
}

/** Маска +7 (XXX) XXX-XX-XX: ввод с 8, 7 или сразу с 9 даёт одинаковый результат. */
export function maskPhone(v: string): string {
  if (v.trim().startsWith('+') && !v.startsWith('+7')) return v.replace(/[^\d+ ()-]/g, '').slice(0, 20)
  let d = v.replace(/\D/g, '')
  if (d[0] === '8' || d[0] === '7') d = d.slice(1)
  d = d.slice(0, 10)
  if (!d) return ''
  let s = '+7 (' + d.slice(0, 3)
  if (d.length >= 3) s += ') ' + d.slice(3, 6)
  if (d.length >= 6) s += '-' + d.slice(6, 8)
  if (d.length >= 8) s += '-' + d.slice(8, 10)
  return s
}

export function LeadForm({ lang, ctx, id = 'lead', onDone }: { lang: Lang; ctx: LeadContext; id?: string; onDone?: () => void }) {
  const t = getDict(lang).form
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, {})
  const [phone, setPhone] = useState('')
  const [ts, setTs] = useState(0)
  const [reset, setReset] = useState(0)
  const path = usePathname()
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => setTs(Date.now()), [reset])

  if (state.ok && reset === 0) {
    return (
      <div className="lead" role="status" aria-live="polite">
        <div className="lead__ok">
          <Icon name="checkCircle" />
          <h3>{t.okTitle}</h3>
          <p className="muted">{t.ok}</p>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              if (onDone) onDone()
              else {
                setPhone('')
                setReset((r) => r + 1)
              }
            }}
          >
            {onDone ? getDict(lang).nav.close : t.again}
          </button>
        </div>
      </div>
    )
  }

  const e = reset === 0 ? (state.errors ?? {}) : {}
  return (
    <form className="lead" action={action} noValidate key={reset} onSubmit={() => reset && setReset(0)}>
      {ctx.title && <h3>{ctx.title}</h3>}
      {ctx.lead && <p className="muted">{ctx.lead}</p>}
      {ctx.label && <div className="lead__ctx">{ctx.label}</div>}
      <input type="hidden" name="kind" value={ctx.kind} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="page" value={path} />
      <input type="hidden" name="ts" value={ts} />
      {ctx.village && <input type="hidden" name="village" value={ctx.village} />}
      {ctx.plot && <input type="hidden" name="plot" value={ctx.plot} />}
      {ctx.house && <input type="hidden" name="house" value={ctx.house} />}
      {ctx.payload && <input type="hidden" name="payload" value={JSON.stringify(ctx.payload)} />}
      <div className="hp" aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="field">
        <span>{t.name}</span>
        <input ref={nameRef} className="input" name="name" autoComplete="name" required minLength={2} maxLength={80} aria-invalid={!!e.name} aria-describedby={e.name ? `${id}-en` : undefined} />
        {e.name && (
          <span className="err" id={`${id}-en`}>
            {t.errName}
          </span>
        )}
      </label>
      <label className="field">
        <span>{t.phone}</span>
        <input
          className="input"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 (900) 000-00-00"
          required
          value={phone}
          onChange={(ev) => setPhone(maskPhone(ev.target.value))}
          aria-invalid={!!e.phone}
          aria-describedby={e.phone ? `${id}-ep` : undefined}
        />
        {e.phone && (
          <span className="err" id={`${id}-ep`}>
            {t.errPhone}
          </span>
        )}
      </label>
      {ctx.kind !== 'callback' && (
        <label className="field">
          <span>{t.message}</span>
          <textarea className="textarea input" name="message" rows={2} maxLength={1000} placeholder={t.messagePh} />
        </label>
      )}
      {(e.spam || state.server) && reset === 0 && (
        <p className="err" role="alert">
          {e.spam ? t.errSpam : t.errServer}
        </p>
      )}
      <button className="btn btn--accent btn--block" disabled={pending}>
        {pending ? t.sending : (ctx.cta ?? t.send)}
      </button>
      <p className="lead__consent">{t.consent}</p>
    </form>
  )
}
