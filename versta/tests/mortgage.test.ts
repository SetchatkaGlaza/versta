import { describe, expect, it } from 'vitest'
import { annuity, calcMortgage, remaining } from '@/lib/mortgage'

const rural = { code: 'rural', rate: 3, minDown: 20, maxLoan: 6_000_000, maxYears: 25 }

describe('annuity', () => {
  it('совпадает с банковской формулой', () => {
    // 3 000 000 под 12% на 10 лет — 43 041 ₽ (эталон банковских калькуляторов)
    expect(Math.round(annuity(3_000_000, 12, 10))).toBe(43_041)
  })
  it('нулевая ставка — равные доли', () => {
    expect(annuity(1_200_000, 0, 10)).toBe(10_000)
  })
  it('нулевой кредит — нулевой платёж', () => {
    expect(annuity(0, 6, 20)).toBe(0)
  })
  it('остаток в начале равен телу, в конце — нулю', () => {
    expect(remaining(2_000_000, 6, 20, 0)).toBeCloseTo(2_000_000, 2)
    expect(remaining(2_000_000, 6, 20, 240)).toBe(0)
    expect(remaining(2_000_000, 6, 20, 120)).toBeLessThan(2_000_000)
  })
})

describe('calcMortgage', () => {
  it('льготная программа в пределах лимита — одна часть', () => {
    const r = calcMortgage({ price: 7_000_000, down: 1_500_000, years: 20, program: rural, marketRate: 18 })
    expect(r.loan).toBe(5_500_000)
    expect(r.parts).toHaveLength(1)
    expect(r.errors).toEqual([])
    expect(r.monthly).toBe(Math.round(annuity(5_500_000, 3, 20)))
    expect(Math.abs(r.overpay - (r.monthly * 240 - 5_500_000))).toBeLessThan(240)
    expect(r.total).toBe(Math.round(r.overpay + 5_500_000 + 1_500_000))
    expect(r.balance).toHaveLength(20)
    expect(r.balance.at(-1)).toBe(0)
  })
  it('сверх лимита — комбинированный кредит по рыночной ставке', () => {
    const r = calcMortgage({ price: 10_000_000, down: 2_000_000, years: 20, program: rural, marketRate: 18 })
    expect(r.parts.map((p) => p.amount)).toEqual([6_000_000, 2_000_000])
    expect(r.parts[1].rate).toBe(18)
    expect(r.monthly).toBeGreaterThan(calcMortgage({ price: 8_000_000, down: 2_000_000, years: 20, program: rural, marketRate: 18 }).monthly)
  })
  it('маленький взнос и долгий срок — ошибки, срок урезается до лимита', () => {
    const r = calcMortgage({ price: 5_000_000, down: 500_000, years: 30, program: rural, marketRate: 18 })
    expect(r.errors).toContain('down')
    expect(r.errors).toContain('years')
    expect(r.balance).toHaveLength(25)
    expect(r.downPct).toBe(10)
  })
  it('взнос не больше цены, доход — вдвое больше платежа', () => {
    const r = calcMortgage({ price: 3_000_000, down: 9_000_000, years: 10, program: rural, marketRate: 18 })
    expect(r.loan).toBe(0)
    expect(r.monthly).toBe(0)
    const q = calcMortgage({ price: 6_000_000, down: 1_200_000, years: 15, program: rural, marketRate: 18 })
    expect(Math.abs(q.income - q.monthly * 2)).toBeLessThanOrEqual(500)
  })
})
