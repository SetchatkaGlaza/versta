'use client'
import { useEffect, useMemo, useState } from 'react'
import { calcMortgage } from '@/lib/mortgage'
import { fmtMln, fmtPrice, getDict, type Lang } from '@/lib/i18n'
import type { L10n } from '@/lib/villages'
import { useLead } from './LeadModal'

export interface CalcProgram {
  code: string
  name: L10n
  rate: number
  minDown: number
  maxLoan: number
  maxYears: number
  who: L10n
}

interface Props {
  lang: Lang
  programs: CalcProgram[]
  price: number
  presets?: { plot?: number; house?: number }
  initialProgram?: string
  village?: string
  plot?: number
  house?: string
  title?: string
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const digits = (s: string) => Number(s.replace(/\D/g, '')) || 0

export function MortgageCalc({ lang, programs, price: price0, presets, initialProgram, village, plot, house }: Props) {
  const t = getDict(lang)
  const tm = t.mortgage
  const lead = useLead()
  const market = programs.find((p) => p.code === 'market') ?? programs[programs.length - 1]
  const [code, setCode] = useState(initialProgram && programs.some((p) => p.code === initialProgram) ? initialProgram : programs[0]?.code)
  const program = programs.find((p) => p.code === code) ?? programs[0]
  const [price, setPrice] = useState(price0)
  const [down, setDown] = useState(Math.round((price0 * Math.max(20, program?.minDown ?? 20)) / 100 / 10000) * 10000)
  const [years, setYears] = useState(Math.min(20, program?.maxYears ?? 20))
  const [preset, setPreset] = useState<'plot' | 'house' | 'custom'>(presets?.house && price0 === presets.house ? 'house' : 'plot')
  const [priceText, setPriceText] = useState<string | null>(null)
  const [downText, setDownText] = useState<string | null>(null)

  // программа сменилась — подтягиваем взнос и срок к её правилам
  useEffect(() => {
    if (!program) return
    setDown((d) => Math.max(d, Math.ceil((price * program.minDown) / 100 / 10000) * 10000))
    setYears((y) => Math.min(y, program.maxYears))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])

  const r = useMemo(
    () => (program ? calcMortgage({ price, down, years, program, marketRate: market.rate }) : null),
    [price, down, years, program, market.rate],
  )
  if (!program || !r) return null

  const setP = (p: number) => {
    const v = clamp(p, 300_000, 60_000_000)
    setPrice(v)
    setDown((d) => clamp(d, 0, v))
  }
  const pricePreset = (k: 'plot' | 'house' | 'custom') => {
    setPreset(k)
    if (k === 'plot' && presets?.plot) setP(presets.plot)
    if (k === 'house' && presets?.house) setP(presets.house)
  }
  const maxBal = Math.max(1, r.balance[0] ?? 1, r.loan)
  const fmt = (n: number) => fmtPrice(lang, n)

  return (
    <div className="calc">
      <div className="calc__in">
        <div className="calc__row">
          <span className="label">{tm.program}</span>
          <div className="calc__programs" role="group" aria-label={tm.program}>
            {programs.map((p) => (
              <button type="button" key={p.code} className="prog" aria-pressed={p.code === code} onClick={() => setCode(p.code)}>
                <b>{p.name[lang]}</b>
                <span>
                  {p.rate}% · {t.common.from} {p.minDown}%
                </span>
              </button>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 13 }}>
            {program.who[lang]}. {tm.limit(fmtMln(lang, program.maxLoan))}
          </p>
        </div>

        {(presets?.plot || presets?.house) && (
          <div className="calc__row">
            <span className="label">{tm.basePrice}</span>
            <div className="chips">
              {presets.plot && (
                <button type="button" className="chip" aria-pressed={preset === 'plot'} onClick={() => pricePreset('plot')}>
                  {tm.presets.plot} · {fmtMln(lang, presets.plot)}
                </button>
              )}
              {presets.house && (
                <button type="button" className="chip" aria-pressed={preset === 'house'} onClick={() => pricePreset('house')}>
                  {tm.presets.house} · {fmtMln(lang, presets.house)}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="calc__row">
          <div className="calc__row-head">
            <label className="label" htmlFor="c-price">
              {tm.price}
            </label>
            <span className="calc__val">
              <input
                id="c-price"
                inputMode="numeric"
                value={priceText ?? fmt(price)}
                onFocus={() => setPriceText(String(price))}
                onChange={(e) => setPriceText(e.target.value)}
                onBlur={() => {
                  setP(digits(priceText ?? ''))
                  setPriceText(null)
                  setPreset('custom')
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            </span>
          </div>
          <input
            className="slider"
            type="range"
            min={500_000}
            max={25_000_000}
            step={50_000}
            value={clamp(price, 500_000, 25_000_000)}
            onChange={(e) => {
              setP(Number(e.target.value))
              setPreset('custom')
            }}
            aria-label={tm.price}
          />
          <div className="calc__hint">
            <span>{fmtMln(lang, 500_000)}</span>
            <span>{fmtMln(lang, 25_000_000)}</span>
          </div>
        </div>

        <div className="calc__row">
          <div className="calc__row-head">
            <label className="label" htmlFor="c-down">
              {tm.down} · {r.downPct}%
            </label>
            <span className="calc__val">
              <input
                id="c-down"
                inputMode="numeric"
                value={downText ?? fmt(down)}
                onFocus={() => setDownText(String(down))}
                onChange={(e) => setDownText(e.target.value)}
                onBlur={() => {
                  setDown(clamp(digits(downText ?? ''), 0, price))
                  setDownText(null)
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            </span>
          </div>
          <input
            className="slider"
            type="range"
            min={0}
            max={price}
            step={10_000}
            value={down}
            onChange={(e) => setDown(Number(e.target.value))}
            aria-label={tm.down}
          />
          <div className="calc__hint">
            <span>0%</span>
            <span>100%</span>
          </div>
        </div>

        <div className="calc__row">
          <div className="calc__row-head">
            <label className="label" htmlFor="c-years">
              {tm.years}
            </label>
            <span className="calc__val">{tm.yearsVal(years)}</span>
          </div>
          <input id="c-years" className="slider" type="range" min={1} max={program.maxYears} value={years} onChange={(e) => setYears(Number(e.target.value))} />
          <div className="calc__hint">
            <span>{tm.yearsVal(1)}</span>
            <span>{tm.yearsVal(program.maxYears)}</span>
          </div>
        </div>
      </div>

      <div className="calc__out" aria-live="polite">
        <span className="label">{tm.monthly}</span>
        <div className="calc__monthly num">{fmt(r.monthly)}</div>
        {r.errors.includes('down') && <div className="calc__warn">{tm.errDown(program.minDown)}</div>}
        <dl className="calc__kv num">
          <dt>{tm.loan}</dt>
          <dd>{fmt(r.loan)}</dd>
          {r.parts.length > 1 &&
            r.parts.map((p, i) => (
              <Frag key={i} a={i === 0 ? tm.partPref(p.rate) : tm.partMarket(p.rate)} b={`${fmt(p.monthly)}`} />
            ))}
          <dt>{tm.overpay}</dt>
          <dd>{fmt(r.overpay)}</dd>
          <dt>{tm.income}</dt>
          <dd>{fmt(r.income)}</dd>
        </dl>
        <div>
          <span className="label">{tm.balance}</span>
          <div className="calc__chart" aria-hidden="true">
            {r.balance.map((b, i) => (
              <i key={i} style={{ height: `${(b / maxBal) * 100}%` }} title={`${i + 1}: ${fmt(b)}`} />
            ))}
          </div>
          <div className="calc__legend">
            <span>1</span>
            <span>{years}</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--light btn--block"
          onClick={() =>
            lead.open({
              kind: 'mortgage',
              village,
              plot,
              house,
              payload: { program: program.code, price, down, years, monthly: r.monthly },
              label: `${program.name[lang]} · ${fmt(r.monthly)} ${lang === 'ru' ? 'в месяц' : 'per month'}`,
            })
          }
        >
          {tm.apply}
        </button>
        <p className="calc__note">{tm.disclaimer}</p>
      </div>
    </div>
  )
}

function Frag({ a, b }: { a: string; b: string }) {
  return (
    <>
      <dt style={{ paddingLeft: 12 }}>{a}</dt>
      <dd>{b}</dd>
    </>
  )
}
