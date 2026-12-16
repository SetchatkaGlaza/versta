// Фильтры каталога участков и посёлков. Чистые функции: разбор адреса → состояние → результат.
// Используются и на сервере (первая отрисовка по ссылке), и в браузере (мгновенный отклик).

export type PlotSort = 'price' | '-price' | 'area' | '-area' | 'village'
export type PlotFeature = 'water' | 'forest' | 'corner' | 'park'

export interface PlotFilter {
  village: string[]
  priceMin?: number
  priceMax?: number
  sotkiMin?: number
  sotkiMax?: number
  features: PlotFeature[]
  gas: boolean
  all: boolean // показывать и проданные/забронированные
  sort: PlotSort
}

export interface FilterablePlot {
  villageSlug: string
  num: number
  sotki: number
  price: number
  status: 'free' | 'reserved' | 'sold'
  features: string[]
}

const SORTS: PlotSort[] = ['price', '-price', 'area', '-area', 'village']
const FEATURES: PlotFeature[] = ['water', 'forest', 'corner', 'park']

type Params = URLSearchParams | Record<string, string | string[] | undefined>

function get(p: Params, k: string): string | undefined {
  if (p instanceof URLSearchParams) return p.get(k) ?? undefined
  const v = p[k]
  return Array.isArray(v) ? v[0] : v
}

const num = (v: string | undefined) => {
  if (v == null || v === '') return undefined
  const n = Number(String(v).replace(/[\s_]/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : undefined
}
const list = (v: string | undefined) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9-]{1,40}$/.test(s))

export function parsePlotFilter(p: Params): PlotFilter {
  const sort = get(p, 'sort') as PlotSort
  return {
    village: [...new Set(list(get(p, 'village')))].sort(),
    priceMin: num(get(p, 'price_min')),
    priceMax: num(get(p, 'price_max')),
    sotkiMin: num(get(p, 'sotki_min')),
    sotkiMax: num(get(p, 'sotki_max')),
    features: [...new Set(list(get(p, 'f')).filter((f): f is PlotFeature => FEATURES.includes(f as PlotFeature)))].sort(),
    gas: get(p, 'gas') === '1',
    all: get(p, 'all') === '1',
    sort: SORTS.includes(sort) ? sort : 'price',
  }
}

/** Стабильная строка запроса: одинаковый фильтр — одна ссылка (для кэша и «поделиться»). */
export function plotFilterQuery(f: PlotFilter): string {
  const q: [string, string][] = []
  if (f.village.length) q.push(['village', [...f.village].sort().join(',')])
  if (f.priceMin != null) q.push(['price_min', String(f.priceMin)])
  if (f.priceMax != null) q.push(['price_max', String(f.priceMax)])
  if (f.sotkiMin != null) q.push(['sotki_min', String(f.sotkiMin)])
  if (f.sotkiMax != null) q.push(['sotki_max', String(f.sotkiMax)])
  if (f.features.length) q.push(['f', [...f.features].sort().join(',')])
  if (f.gas) q.push(['gas', '1'])
  if (f.all) q.push(['all', '1'])
  if (f.sort !== 'price') q.push(['sort', f.sort])
  return q.map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%2C/g, ',')}`).join('&')
}

export function countActive(f: PlotFilter): number {
  return (
    f.village.length +
    f.features.length +
    (f.priceMin != null || f.priceMax != null ? 1 : 0) +
    (f.sotkiMin != null || f.sotkiMax != null ? 1 : 0) +
    (f.gas ? 1 : 0) +
    (f.all ? 1 : 0)
  )
}

/**
 * Отбор и сортировка. gasVillages — посёлки, где газ уже есть (признак посёлка, а не участка).
 * Свободные всегда выше забронированных и проданных.
 */
export function applyPlotFilter<T extends FilterablePlot>(plots: T[], f: PlotFilter, gasVillages: Set<string> = new Set()): T[] {
  const rank = { free: 0, reserved: 1, sold: 2 }
  const out = plots.filter(
    (p) =>
      (f.all || p.status === 'free') &&
      (!f.village.length || f.village.includes(p.villageSlug)) &&
      (f.priceMin == null || p.price >= f.priceMin) &&
      (f.priceMax == null || p.price <= f.priceMax) &&
      (f.sotkiMin == null || p.sotki >= f.sotkiMin) &&
      (f.sotkiMax == null || p.sotki <= f.sotkiMax) &&
      f.features.every((x) => p.features.includes(x)) &&
      (!f.gas || gasVillages.has(p.villageSlug)),
  )
  const cmp: Record<PlotSort, (a: T, b: T) => number> = {
    price: (a, b) => a.price - b.price,
    '-price': (a, b) => b.price - a.price,
    area: (a, b) => a.sotki - b.sotki,
    '-area': (a, b) => b.sotki - a.sotki,
    village: (a, b) => a.villageSlug.localeCompare(b.villageSlug) || a.num - b.num,
  }
  return out.sort((a, b) => rank[a.status] - rank[b.status] || cmp[f.sort](a, b) || a.num - b.num)
}

/** Счётчики для кнопок фильтра: сколько участков останется, если добавить значение. */
export function featureCounts<T extends FilterablePlot>(plots: T[], f: PlotFilter, gasVillages: Set<string>) {
  const res: Record<string, number> = {}
  for (const x of FEATURES) {
    const g = { ...f, features: f.features.includes(x) ? f.features : [...f.features, x] }
    res[x] = applyPlotFilter(plots, g, gasVillages).length
  }
  return res
}

export function priceBounds(plots: FilterablePlot[]): [number, number] {
  const free = plots.filter((p) => p.status === 'free')
  const src = free.length ? free : plots
  if (!src.length) return [0, 0]
  const lo = Math.min(...src.map((p) => p.price))
  const hi = Math.max(...src.map((p) => p.price))
  return [Math.floor(lo / 100000) * 100000, Math.ceil(hi / 100000) * 100000]
}

// --- посёлки ---

export interface VillageFilter {
  direction: string[]
  kmMax?: number
  priceMax?: number
  gas: boolean
  water: boolean
  program?: string
}

export interface FilterableVillage {
  slug: string
  direction: string
  km: number
  comms: { gas: boolean | 'soon' }
  nature: string[]
  mortgage: string[]
  stats: { priceFrom: number | null; free: number }
}

export function parseVillageFilter(p: Params): VillageFilter {
  const prog = get(p, 'program')
  return {
    direction: [...new Set(list(get(p, 'dir')))].sort(),
    kmMax: num(get(p, 'km')),
    priceMax: num(get(p, 'price_max')),
    gas: get(p, 'gas') === '1',
    water: get(p, 'water') === '1',
    program: prog && /^[a-z]{2,12}$/.test(prog) ? prog : undefined,
  }
}

export function applyVillageFilter<T extends FilterableVillage>(vs: T[], f: VillageFilter): T[] {
  return vs.filter(
    (v) =>
      (!f.direction.length || f.direction.includes(v.direction)) &&
      (f.kmMax == null || v.km <= f.kmMax) &&
      (f.priceMax == null || (v.stats.priceFrom != null && v.stats.priceFrom <= f.priceMax)) &&
      (!f.gas || v.comms.gas === true) &&
      (!f.water || v.nature.includes('lake') || v.nature.includes('river')) &&
      (!f.program || v.mortgage.includes(f.program)),
  )
}
