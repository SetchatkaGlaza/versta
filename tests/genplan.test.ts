import { describe, expect, it } from 'vitest'
import { area, centroid, inside, rng, squircle, distToEdge } from '@/lib/geo'
import { buildPlan } from '@/lib/genplan'
import { VILLAGES } from '@/lib/villages'

describe('geo', () => {
  it('площадь и центр прямоугольника', () => {
    const sq: [number, number][] = [[0, 0], [10, 0], [10, 5], [0, 5]]
    expect(Math.abs(area(sq))).toBe(50)
    expect(centroid(sq)).toEqual([5, 2.5])
    expect(inside([5, 2], sq)).toBe(true)
    expect(inside([11, 2], sq)).toBe(false)
    expect(distToEdge([5, 2], sq)).toBeCloseTo(2)
  })
  it('генератор случайных чисел детерминирован', () => {
    const a = rng(42), b = rng(42)
    const xs = Array.from({ length: 5 }, a)
    expect(xs).toEqual(Array.from({ length: 5 }, b))
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
  })
  it('контур посёлка замкнут вокруг центра', () => {
    const s = squircle(100, 80, 90, 60, 1, 0.03, 3.2)
    expect(inside([100, 80], s)).toBe(true)
    expect(inside([5, 5], s)).toBe(false)
  })
})

describe.each(VILLAGES.map((v) => [v.slug, v] as const))('генплан %s', (_slug, v) => {
  const plan = buildPlan(v.plan)
  it('одинаковая спецификация — одинаковый план', () => {
    expect(JSON.stringify(buildPlan(v.plan))).toBe(JSON.stringify(plan))
  })
  it('все зоны из спецификации на месте', () => {
    for (const z of v.plan.zones) expect(plan.zones.map((x) => x.type)).toContain(z.type)
  })
  it('номера участков идут подряд с 1', () => {
    expect(plan.plots.map((p) => p.num)).toEqual(plan.plots.map((_, i) => i + 1))
  })
  it('участки внутри границы и не пересекаются', () => {
    for (const p of plan.plots) for (const q of p.poly) expect(inside(q, plan.boundary)).toBe(true)
    const box = plan.plots.map((p) => {
      const xs = p.poly.map((q) => q[0]), ys = p.poly.map((q) => q[1])
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    })
    for (let i = 0; i < box.length; i++)
      for (let j = i + 1; j < box.length; j++) {
        const [a, b] = [box[i], box[j]]
        const overlap = Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5
        expect(overlap, `участки ${i + 1} и ${j + 1}`).toBe(false)
      }
  })
  it('площадь в сотках совпадает с нарисованной', () => {
    for (const p of plan.plots) {
      expect(Math.abs(Math.abs(area(p.poly)) - p.areaM2)).toBeLessThan(1)
      expect(Math.abs(p.sotki - p.areaM2 / 100)).toBeLessThanOrEqual(0.0501)
    }
  })
  it('цена кратна 10 000 и растёт с площадью при равных особенностях', () => {
    for (const p of plan.plots) expect(p.price % 10_000).toBe(0)
    const plain = plan.plots.filter((p) => p.features.filter((f) => f !== 'house').length === 0).sort((a, b) => a.sotki - b.sotki)
    if (plain.length > 1) expect(plain.at(-1)!.price).toBeGreaterThanOrEqual(plain[0].price)
  })
  it('у каждого участка есть улица из списка, дома только на проданных', () => {
    for (const p of plan.plots) {
      expect(v.plan.streets).toContain(p.street)
      if (p.features.includes('house')) expect(p.status).toBe('sold')
    }
  })
  it('доли статусов ровно как в спецификации', () => {
    const n = plan.plots.length
    expect(plan.plots.filter((p) => p.status === 'sold').length).toBe(Math.round(n * v.plan.soldShare))
    expect(plan.plots.filter((p) => p.status === 'reserved').length).toBe(Math.round(n * v.plan.reservedShare))
  })
})
