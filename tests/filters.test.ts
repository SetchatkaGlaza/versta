import { describe, expect, it } from 'vitest'
import {
  applyPlotFilter, applyVillageFilter, countActive, featureCounts, parsePlotFilter, parseVillageFilter, plotFilterQuery, priceBounds,
  type FilterablePlot,
} from '@/lib/filters'

const P = (villageSlug: string, num: number, sotki: number, price: number, status: FilterablePlot['status'], features: string[] = []) =>
  ({ villageSlug, num, sotki, price, status, features })

const plots = [
  P('a', 1, 12, 1_200_000, 'free', ['water', 'corner']),
  P('a', 2, 10, 900_000, 'free', ['forest']),
  P('a', 3, 11, 1_000_000, 'sold', ['water']),
  P('b', 1, 15, 700_000, 'free', ['forest', 'park']),
  P('b', 2, 14, 650_000, 'reserved'),
]

describe('parsePlotFilter', () => {
  it('разбирает адрес и отбрасывает мусор', () => {
    const f = parsePlotFilter(new URLSearchParams('village=b,a,<script>&price_max=1 000 000&f=water,lava&sort=hack&gas=1'))
    expect(f.village).toEqual(['a', 'b'])
    expect(f.priceMax).toBe(1_000_000)
    expect(f.features).toEqual(['water'])
    expect(f.sort).toBe('price')
    expect(f.gas).toBe(true)
  })
  it('понимает объект searchParams из Next', () => {
    const f = parsePlotFilter({ village: ['a', 'b'], sotki_min: '-5', all: '1' })
    expect(f.village).toEqual(['a'])
    expect(f.sotkiMin).toBeUndefined()
    expect(f.all).toBe(true)
  })
  it('разбор и сборка взаимно обратны, ссылка стабильна', () => {
    const q = 'village=a,b&price_min=500000&sotki_max=14&f=forest,water&all=1&sort=-area'
    expect(plotFilterQuery(parsePlotFilter(new URLSearchParams(q)))).toBe(q)
    expect(plotFilterQuery(parsePlotFilter(new URLSearchParams('f=water,forest&village=b,a')))).toBe('village=a,b&f=forest,water')
    expect(plotFilterQuery(parsePlotFilter(new URLSearchParams('')))).toBe('')
  })
  it('считает активные фильтры', () => {
    expect(countActive(parsePlotFilter(new URLSearchParams('village=a&price_min=1&price_max=2&f=water')))).toBe(3)
  })
})

describe('applyPlotFilter', () => {
  const none = parsePlotFilter(new URLSearchParams(''))
  it('по умолчанию — только свободные, дешевле выше', () => {
    expect(applyPlotFilter(plots, none).map((p) => `${p.villageSlug}${p.num}`)).toEqual(['b1', 'a2', 'a1'])
  })
  it('all=1 — свободные выше проданных при любой сортировке', () => {
    const r = applyPlotFilter(plots, { ...none, all: true, sort: '-price' })
    expect(r.map((p) => p.status)).toEqual(['free', 'free', 'free', 'reserved', 'sold'])
    expect(r[0].price).toBe(1_200_000)
  })
  it('особенности — все сразу (И), диапазоны включительно', () => {
    expect(applyPlotFilter(plots, { ...none, features: ['forest', 'park'] }).map((p) => p.num)).toEqual([1])
    expect(applyPlotFilter(plots, { ...none, priceMin: 900_000, priceMax: 1_200_000 })).toHaveLength(2)
    expect(applyPlotFilter(plots, { ...none, sotkiMin: 12, sotkiMax: 12 })).toHaveLength(1)
  })
  it('газ — признак посёлка', () => {
    expect(applyPlotFilter(plots, { ...none, gas: true }, new Set(['b'])).every((p) => p.villageSlug === 'b')).toBe(true)
  })
  it('счётчики особенностей учитывают текущий фильтр', () => {
    expect(featureCounts(plots, { ...none, village: ['a'] }, new Set())).toEqual({ water: 1, forest: 1, corner: 1, park: 0 })
  })
  it('границы цены — по свободным, с округлением', () => {
    expect(priceBounds(plots)).toEqual([700_000, 1_200_000])
    expect(priceBounds([])).toEqual([0, 0])
  })
})

describe('посёлки', () => {
  const vs = [
    { slug: 'x', direction: 'north', km: 32, comms: { gas: 'soon' as const }, nature: ['lake'], mortgage: ['rural'], stats: { priceFrom: 1_100_000, free: 3 } },
    { slug: 'y', direction: 'east', km: 8, comms: { gas: true }, nature: ['field'], mortgage: ['it'], stats: { priceFrom: 900_000, free: 9 } },
    { slug: 'z', direction: 'south', km: 10, comms: { gas: true }, nature: ['river'], mortgage: ['rural'], stats: { priceFrom: null, free: 0 } },
  ]
  it('направление, расстояние, газ, вода, программа', () => {
    const f = (q: string) => applyVillageFilter(vs, parseVillageFilter(new URLSearchParams(q))).map((v) => v.slug)
    expect(f('')).toEqual(['x', 'y', 'z'])
    expect(f('dir=north,south')).toEqual(['x', 'z'])
    expect(f('km=10')).toEqual(['y', 'z'])
    expect(f('gas=1')).toEqual(['y', 'z'])
    expect(f('water=1')).toEqual(['x', 'z'])
    expect(f('program=rural&gas=1')).toEqual(['z'])
    expect(f('price_max=1000000')).toEqual(['y'])
    expect(f('program=RURAL;drop')).toEqual(['x', 'y', 'z'])
  })
})
