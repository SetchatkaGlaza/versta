'use client'
import { useState, useTransition } from 'react'
import type { Result } from '@/app/admin/actions'
import { fmtNum } from '@/lib/i18n'
import { useToast } from './Toast'

export interface Col {
  key: string
  label: string
  /** money — с разделителями тысяч; num — дробное число */
  type: 'money' | 'num' | 'int' | 'bool'
  suffix?: string
  width?: number
}
export interface Row {
  id: number
  title: string
  sub?: string
  href?: string
  img?: string
  values: Record<string, number | boolean>
}

/** Таблица с правкой прямо в ячейках: изменённая строка подсвечивается и сохраняется своей кнопкой. */
export function InlineTable({ cols, rows: initial, save }: { cols: Col[]; rows: Row[]; save: (id: number, patch: Record<string, number | boolean>) => Promise<Result> }) {
  const [rows, setRows] = useState(initial)
  const [draft, setDraft] = useState<Record<number, Record<string, string | boolean>>>({})
  const [pending, start] = useTransition()
  const toast = useToast()

  const val = (r: Row, c: Col) => draft[r.id]?.[c.key] ?? (c.type === 'bool' ? r.values[c.key] : String(r.values[c.key]))
  const edit = (id: number, key: string, v: string | boolean) => setDraft((d) => ({ ...d, [id]: { ...d[id], [key]: v } }))
  const changed = (r: Row) => cols.some((c) => draft[r.id]?.[c.key] !== undefined && String(draft[r.id][c.key]) !== String(r.values[c.key]))

  const commit = (r: Row) => {
    const patch: Record<string, number | boolean> = {}
    for (const c of cols) {
      const d = draft[r.id]?.[c.key]
      if (d === undefined) continue
      patch[c.key] = c.type === 'bool' ? Boolean(d) : Number(String(d).replace(',', '.').replace(/[^\d.]/g, ''))
    }
    start(async () => {
      const res = await save(r.id, patch)
      toast(res)
      if (res.ok) {
        setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, values: { ...x.values, ...patch } } : x)))
        setDraft((d) => {
          const { [r.id]: _, ...rest } = d
          return rest
        })
      }
    })
  }

  return (
    <div className="adm-table-wrap">
      <table className="adm-table adm-table--edit">
        <thead>
          <tr>
            <th />
            {cols.map((c) => (
              <th key={c.key} className={c.type === 'bool' ? '' : 'r'} style={{ width: c.width }}>
                {c.label}
              </th>
            ))}
            <th style={{ width: 120 }} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const dirty = changed(r)
            return (
              <tr key={r.id} data-dirty={dirty || undefined}>
                <td>
                  <div className="adm-rowtitle">
                    {r.img && <img src={r.img} alt="" width={64} height={40} loading="lazy" />}
                    <div>
                      {r.href ? (
                        <a href={r.href} target="_blank" rel="noreferrer">
                          <b>{r.title}</b>
                        </a>
                      ) : (
                        <b>{r.title}</b>
                      )}
                      {r.sub && <small>{r.sub}</small>}
                    </div>
                  </div>
                </td>
                {cols.map((c) => (
                  <td key={c.key} className={c.type === 'bool' ? '' : 'r'}>
                    {c.type === 'bool' ? (
                      <label className="adm-switch">
                        <input type="checkbox" checked={Boolean(val(r, c))} onChange={(e) => edit(r.id, c.key, e.target.checked)} aria-label={`${c.label}: ${r.title}`} />
                        <span />
                      </label>
                    ) : (
                      <span className="adm-cell">
                        <input
                          className="input"
                          inputMode={c.type === 'num' ? 'decimal' : 'numeric'}
                          value={c.type === 'money' ? fmtNum('ru', Number(String(val(r, c)).replace(/\D/g, '')) || 0) : String(val(r, c))}
                          onChange={(e) => edit(r.id, c.key, c.type === 'money' ? e.target.value.replace(/\D/g, '') : e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && dirty && commit(r)}
                          aria-label={`${c.label}: ${r.title}`}
                        />
                        {c.suffix && <em>{c.suffix}</em>}
                      </span>
                    )}
                  </td>
                ))}
                <td className="r">
                  <button className="btn btn--sm" disabled={!dirty || pending} onClick={() => commit(r)}>
                    Сохранить
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
