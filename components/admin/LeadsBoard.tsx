'use client'
import { useMemo, useState, useTransition } from 'react'
import { moveLead, noteLead, reserveLead } from '@/app/admin/actions'
import type { LeadRow, LeadStatus } from '@/lib/admin'
import { fmtMln, fmtPrice } from '@/lib/i18n'
import { formatPhone } from '@/lib/phone'
import { KIND_LABEL, STATUS_LABEL, ago } from './labels'
import { useToast } from './Toast'

const COLS: LeadStatus[] = ['new', 'work', 'viewing', 'deal', 'lost']

export function LeadsBoard({ initial }: { initial: LeadRow[] }) {
  const [leads, setLeads] = useState(initial)
  const [open, setOpen] = useState<number | null>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const [over, setOver] = useState<LeadStatus | null>(null)
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [, start] = useTransition()
  const toast = useToast()

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    const digits = s.replace(/\D/g, '')
    return leads.filter(
      (l) =>
        (!kind || l.kind === kind) &&
        (!s || l.name.toLowerCase().includes(s) || (digits.length >= 3 && l.phone.includes(digits)) || l.village?.toLowerCase().includes(s)),
    )
  }, [leads, q, kind])

  const move = (id: number, status: LeadStatus) => {
    const prev = leads.find((l) => l.id === id)
    if (!prev || prev.status === status) return
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)))
    start(async () => {
      const r = await moveLead(id, status)
      if (!r.ok) {
        setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status: prev.status } : l)))
        toast(r)
      } else toast(`${prev.name} → ${STATUS_LABEL[status]}`)
    })
  }

  const current = leads.find((l) => l.id === open) ?? null

  return (
    <>
      <div className="adm-toolbar">
        <input className="input" type="search" placeholder="Имя, телефон или посёлок" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск заявок" />
        <select className="select" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Тип заявки">
          <option value="">Все типы</option>
          {Object.entries(KIND_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div className="kanban">
        {COLS.map((c) => {
          const items = shown.filter((l) => l.status === c)
          return (
            <section
              key={c}
              className={`kanban__col kanban__col--${c}`}
              data-over={over === c || undefined}
              onDragOver={(e) => {
                e.preventDefault()
                setOver(c)
              }}
              onDragLeave={() => setOver((o) => (o === c ? null : o))}
              onDrop={(e) => {
                e.preventDefault()
                setOver(null)
                if (drag != null) move(drag, c)
                setDrag(null)
              }}
              aria-label={STATUS_LABEL[c]}
            >
              <h2>
                {STATUS_LABEL[c]} <span>{items.length}</span>
              </h2>
              <div className="kanban__items">
                {items.map((l) => (
                  <article
                    key={l.id}
                    className="lead"
                    draggable
                    data-dragging={drag === l.id || undefined}
                    onDragStart={(e) => {
                      setDrag(l.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragEnd={() => setDrag(null)}
                    onClick={() => setOpen(l.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setOpen(l.id)}
                    tabIndex={0}
                  >
                    <div className="lead__top">
                      <span className={`lead__kind lead__kind--${l.kind}`}>{KIND_LABEL[l.kind]}</span>
                      <time>{ago(l.createdAt)}</time>
                    </div>
                    <b>{l.name}</b>
                    <span className="lead__phone">{formatPhone(l.phone)}</span>
                    {(l.village || l.house) && (
                      <small>
                        {l.village}
                        {l.plotNum && `, № ${l.plotNum}`}
                        {l.house && `${l.village ? ' · ' : ''}${l.house}`}
                      </small>
                    )}
                    {summary(l) && <small className="lead__sum">{summary(l)}</small>}
                    {l.note && <small className="lead__note">✎ {l.note}</small>}
                  </article>
                ))}
                {!items.length && <p className="kanban__empty">Пусто</p>}
              </div>
            </section>
          )
        })}
      </div>

      {current && (
        <LeadDrawer
          key={current.id}
          lead={current}
          onClose={() => setOpen(null)}
          onMove={(s) => move(current.id, s)}
          onNote={(note) =>
            start(async () => {
              const r = await noteLead(current.id, note)
              setLeads((ls) => ls.map((l) => (l.id === current.id ? { ...l, note: note.trim() || null } : l)))
              toast(r)
            })
          }
          onReserve={() =>
            start(async () => {
              const r = await reserveLead(current.id)
              toast(r)
              if (r.ok) setLeads((ls) => ls.map((l) => (l.id === current.id && l.status === 'new' ? { ...l, status: 'work' } : l)))
            })
          }
        />
      )}
    </>
  )
}

function summary(l: LeadRow): string | null {
  const p = l.payload as Record<string, number | string> | null
  if (l.kind === 'mortgage' && p?.monthly) return `${fmtPrice('ru', Number(p.monthly))}/мес · ${fmtMln('ru', Number(p.price))}`
  if (l.kind === 'viewing' && p?.date) return `Просмотр: ${p.date}${p.time ? `, ${p.time}` : ''}`
  if (l.plotPrice) return fmtPrice('ru', l.plotPrice)
  return null
}

function LeadDrawer({
  lead,
  onClose,
  onMove,
  onNote,
  onReserve,
}: {
  lead: LeadRow
  onClose: () => void
  onMove: (s: LeadStatus) => void
  onNote: (n: string) => void
  onReserve: () => void
}) {
  const [note, setNote] = useState(lead.note ?? '')
  const p = lead.payload ?? {}
  return (
    <div className="ld" role="dialog" aria-modal="true" aria-label={`Заявка ${lead.name}`} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <button className="ld__backdrop" aria-label="Закрыть" onClick={onClose} />
      <div className="ld__panel">
        <header>
          <div>
            <span className={`lead__kind lead__kind--${lead.kind}`}>{KIND_LABEL[lead.kind]}</span>
            <h2>{lead.name}</h2>
            <a href={`tel:${lead.phone}`} className="ld__phone">
              {formatPhone(lead.phone)}
            </a>
          </div>
          <button className="ld__x" onClick={onClose} aria-label="Закрыть" autoFocus>
            ×
          </button>
        </header>
        <div className="ld__actions">
          <a className="btn btn--sm" href={`tel:${lead.phone}`}>
            Позвонить
          </a>
          <a className="btn btn--sm btn--ghost" href={`https://wa.me/${lead.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          {lead.plotNum && (
            <button className="btn btn--sm btn--accent" onClick={onReserve}>
              Забронировать № {lead.plotNum}
            </button>
          )}
        </div>
        <label className="field">
          <span>Этап</span>
          <select className="select" value={lead.status} onChange={(e) => onMove(e.target.value as LeadStatus)}>
            {COLS.map((c) => (
              <option key={c} value={c}>
                {STATUS_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
        <dl className="ld__dl">
          <dt>Поступила</dt>
          <dd>
            {new Date(lead.createdAt.replace(' ', 'T') + 'Z').toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })} ({ago(lead.createdAt)})
          </dd>
          {lead.village && (
            <>
              <dt>Посёлок</dt>
              <dd>
                {lead.villageSlug ? (
                  <a href={`/admin/villages/${lead.villageSlug}${lead.plotNum ? `?plot=${lead.plotNum}` : ''}`}>
                    {lead.village}
                    {lead.plotNum && `, участок № ${lead.plotNum}`}
                  </a>
                ) : (
                  lead.village
                )}
                {lead.plotPrice && ` · ${fmtPrice('ru', lead.plotPrice)}`}
              </dd>
            </>
          )}
          {lead.house && (
            <>
              <dt>Проект</dt>
              <dd>{lead.house}</dd>
            </>
          )}
          {lead.kind === 'mortgage' && 'monthly' in p && (
            <>
              <dt>Расчёт</dt>
              <dd>
                {fmtMln('ru', Number(p.price))}, взнос {fmtMln('ru', Number(p.down))}, {String(p.years)} лет → <b>{fmtPrice('ru', Number(p.monthly))}/мес</b>
                {p.program ? ` (${String(p.program)})` : ''}
              </dd>
            </>
          )}
          {'date' in p && (
            <>
              <dt>Просмотр</dt>
              <dd>
                {String(p.date)} {p.time ? String(p.time) : ''}
              </dd>
            </>
          )}
          {lead.message && (
            <>
              <dt>Комментарий</dt>
              <dd>{lead.message}</dd>
            </>
          )}
          <dt>Страница</dt>
          <dd>
            {lead.page ?? '—'} · {lead.lang.toUpperCase()}
          </dd>
          <dt>Telegram</dt>
          <dd>{lead.notified ? 'отправлено' : 'не настроен'}</dd>
        </dl>
        <label className="field">
          <span>Заметка менеджера</span>
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Например: перезвонить в пятницу после 18" />
        </label>
        <button className="btn btn--ghost btn--sm" onClick={() => onNote(note)} disabled={note === (lead.note ?? '')}>
          Сохранить заметку
        </button>
      </div>
    </div>
  )
}
