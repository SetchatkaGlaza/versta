// Генератор генплана посёлка. Чистая функция: спецификация → улицы, участки, зоны.
// Всё в метрах, поэтому площадь участка на карточке совпадает с нарисованной.
import { area, blob, centroid, distToEdge, inside, rng, round, squircle, type Pt } from './geo'

export type Feature = 'water' | 'forest' | 'corner' | 'park' | 'house'
export type ZoneType = 'park' | 'playground' | 'sport' | 'beach' | 'shop' | 'entry' | 'pond'
export type Status = 'free' | 'reserved' | 'sold'

export interface PlanSpec {
  seed: number
  w: number
  h: number
  depth: number // глубина участка, м
  widthMin: number
  widthMax: number
  road?: number
  boulevard?: number
  wobble?: number
  water?: 'top' | 'right' | 'left' // с какой стороны озеро/река
  forest?: boolean // посёлок в лесу: крайние участки «у леса»
  streets: string[] // названия улиц сверху вниз (ru|en)
  zones: { type: ZoneType; at: [number, number]; count: number }[] // at — точка на схеме в долях ширины/высоты
  pricePerSotka: number // ₽ за сотку
  soldShare: number
  reservedShare: number
  houseShare?: number // доля проданных участков с уже построенным домом
}

export interface PlanPlot {
  num: number
  poly: Pt[]
  center: Pt
  areaM2: number
  sotki: number
  street: string
  features: Feature[]
  status: Status
  price: number
}

export interface PlanZone {
  type: ZoneType
  poly: Pt[]
  center: Pt
}

export interface Plan {
  w: number
  h: number
  boundary: Pt[]
  water: Pt[] | null
  roads: { x: number; y: number; w: number; h: number; main?: boolean }[]
  streetLabels: { text: string; x: number; y: number }[]
  plots: PlanPlot[]
  zones: PlanZone[]
  entrance: Pt
  trees: Pt[]
}

const sotki = (m2: number) => round(m2 / 100, 1)

export function buildPlan(s: PlanSpec): Plan {
  const road = s.road ?? 8
  const blv = s.boulevard ?? 14
  const r = rng(s.seed)
  // посёлок у воды сдвигаем от берега, чтобы на схеме было видно озеро/реку
  const shift = s.water === 'top' ? [0, 0.1] : s.water === 'right' ? [-0.08, 0] : s.water === 'left' ? [0.08, 0] : [0, 0]
  const cx = s.w * (0.5 + shift[0])
  const cy = s.h * (0.5 + shift[1])
  const rx = s.w * (s.water === 'right' || s.water === 'left' ? 0.4 : 0.47)
  const ry = s.h * (s.water === 'top' ? 0.38 : 0.45)
  const boundary = squircle(cx, cy, rx, ry, s.seed + 7, s.wobble ?? 0.05, 3.2)

  // ряды: [ряд][улица][ряд][ряд][улица]...[ряд]; улиц столько, сколько помещается по высоте
  type Row = { y: number; street: number }
  const rows: Row[] = []
  const roads: Plan['roads'] = []
  const streetLabels: Plan['streetLabels'] = []
  const yMax = cy + ry * 0.93
  let y = cy - ry * 0.9
  let street = 0
  rows.push({ y, street: 0 })
  y += s.depth
  while (y + road + s.depth <= yMax) {
    const name = s.streets[street % s.streets.length]
    roads.push({ x: 0, y: round(y), w: s.w, h: road })
    streetLabels.push({ text: name, x: 0, y: round(y + road / 2) })
    y += road
    rows.push({ y, street })
    y += s.depth
    street++
    if (y + s.depth + road + s.depth <= yMax) {
      rows.push({ y, street })
      y += s.depth
    } else break
  }
  // бульвар от въезда до верхней улицы
  const topRoad = roads[0]?.y ?? cy
  roads.push({ x: round(cx - blv / 2), y: topRoad, w: blv, h: round(s.h - topRoad), main: true })

  const plots: PlanPlot[] = []
  const zones: PlanZone[] = []

  rows.forEach((row, ri) => {
    for (const side of ['L', 'R'] as const) {
      let x = side === 'L' ? cx - blv / 2 : cx + blv / 2
      let idx = 0
      for (let guard = 0; guard < 40; guard++) {
        const wdt = round(s.widthMin + r() * (s.widthMax - s.widthMin))
        const x1 = side === 'L' ? x - wdt : x
        const x2 = side === 'L' ? x : x + wdt
        const poly: Pt[] = [
          [round(x1), round(row.y)],
          [round(x2), round(row.y)],
          [round(x2), round(row.y + s.depth)],
          [round(x1), round(row.y + s.depth)],
        ]
        const ok = poly.every((p) => inside(p, boundary) && distToEdge(p, boundary) > 3)
        if (!ok) break
        {
          const features: Feature[] = []
          if (idx === 0) features.push('corner')
          plots.push({
            num: 0,
            poly,
            center: centroid(poly).map((v) => round(v)) as Pt,
            areaM2: round(area(poly)),
            sotki: sotki(area(poly)),
            street: s.streets[Math.min(row.street, s.streets.length - 1) % s.streets.length],
            features,
            status: 'free',
            price: 0,
          })
        }
        x = side === 'L' ? x - wdt : x + wdt
        idx++
      }
    }
  })

  // зоны (парк, пляж, площадка…) забирают ближайшие к заданной точке соседние участки одного ряда
  const bbox = (polys: Pt[][]): Pt[] => {
    const xs = polys.flatMap((p) => p.map((q) => q[0]))
    const ys = polys.flatMap((p) => p.map((q) => q[1]))
    return [
      [Math.min(...xs), Math.min(...ys)],
      [Math.max(...xs), Math.min(...ys)],
      [Math.max(...xs), Math.max(...ys)],
      [Math.min(...xs), Math.max(...ys)],
    ]
  }
  for (const z of s.zones) {
    if (!plots.length) break
    const tx = z.at[0] * s.w
    const ty = z.at[1] * s.h
    const d = (p: PlanPlot) => Math.hypot(p.center[0] - tx, p.center[1] - ty)
    const first = plots.reduce((a, b) => (d(b) < d(a) ? b : a))
    const sameRow = plots
      .filter((p) => Math.abs(p.center[1] - first.center[1]) < 1 && Math.sign(p.center[0] - cx) === Math.sign(first.center[0] - cx))
      .sort((a, b) => Math.abs(a.center[0] - first.center[0]) - Math.abs(b.center[0] - first.center[0]))
      .slice(0, z.count)
    for (const p of sameRow) plots.splice(plots.indexOf(p), 1)
    const poly = bbox(sameRow.map((p) => p.poly))
    zones.push({ type: z.type, poly, center: centroid(poly).map((v) => round(v)) as Pt })
  }

  // площадь у въезда: КПП, парковка, если внизу осталось место
  const lastBottom = Math.max(...plots.map((p) => p.poly[2][1]))
  const gateY = cy + ry * 0.98
  if (gateY - lastBottom > 26) {
    const poly: Pt[] = [
      [round(cx - 46), round(lastBottom + 8)],
      [round(cx + 46), round(lastBottom + 8)],
      [round(cx + 46), round(gateY - 8)],
      [round(cx - 46), round(gateY - 8)],
    ]
    zones.push({ type: 'entry', poly, center: centroid(poly).map((v) => round(v)) as Pt })
  }

  // КПП у въезда
  const entrance: Pt = [round(cx), round(Math.min(s.h - 6, cy + ry * 1.02))]

  // вода: широкий «берег» за контуром посёлка
  let water: Pt[] | null = null
  if (s.water === 'top') water = blob(s.w * 0.5, cy - ry + 2 - s.h * 0.6, s.w * 1.5, s.h * 0.6, s.seed + 3, 0.025, 40)
  if (s.water === 'right') water = blob(cx + rx - 2 + s.w * 0.5, s.h * 0.5, s.w * 0.5, s.h * 1.5, s.seed + 3, 0.025, 40)
  if (s.water === 'left') water = blob(cx - rx + 2 - s.w * 0.5, s.h * 0.5, s.w * 0.5, s.h * 1.5, s.seed + 3, 0.025, 40)

  // признаки «у воды» и «у леса»
  for (const p of plots) {
    if (water && Math.min(...p.poly.map((q) => distToEdge(q, water!))) < s.depth * 1.25) p.features.push('water')
    if (s.forest && Math.min(...p.poly.map((q) => distToEdge(q, boundary))) < 9) p.features.push('forest')
    if (zones.some((z) => z.type === 'park' && Math.hypot(z.center[0] - p.center[0], z.center[1] - p.center[1]) < 70))
      p.features.push('park')
  }

  // нумерация: сверху вниз, слева направо
  plots.sort((a, b) => a.poly[0][1] - b.poly[0][1] || a.center[0] - b.center[0])
  plots.forEach((p, i) => (p.num = i + 1))

  // цены
  for (const p of plots) {
    let k = 1
    if (p.features.includes('water')) k *= 1.35
    if (p.features.includes('forest')) k *= 1.12
    if (p.features.includes('corner')) k *= 1.05
    if (p.features.includes('park')) k *= 1.04
    p.price = Math.round((p.sotki * s.pricePerSotka * k) / 10000) * 10000
  }

  // статусы: ровно заданные доли; ближе к въезду и у воды раскупали раньше, плюс немного случайности
  const score = (p: PlanPlot) => {
    const nearGate = (p.center[1] - (cy - ry)) / (2 * ry) // 0 у дальнего края … 1 у въезда
    return nearGate + (p.features.includes('water') ? 0.35 : 0) + r() * 0.9
  }
  const ranked = plots.map((p) => ({ p, sc: score(p) })).sort((a, b) => b.sc - a.sc)
  const nSold = Math.round(plots.length * s.soldShare)
  const nRes = Math.round(plots.length * s.reservedShare)
  ranked.forEach(({ p }, i) => {
    p.status = i < nSold ? 'sold' : 'free'
  })
  // бронь — среди оставшихся, вперемешку
  ranked
    .slice(nSold)
    .map(({ p }) => ({ p, k: r() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, nRes)
    .forEach(({ p }) => (p.status = 'reserved'))
  for (const p of plots) if (p.status === 'sold' && r() < (s.houseShare ?? 0)) p.features.push('house')

  // деревья за контуром посёлка и в парках
  const trees: Pt[] = []
  const density = s.forest ? 0.0016 : 0.0007
  const n = Math.round(s.w * s.h * density)
  for (let i = 0; i < n * 3 && trees.length < n; i++) {
    const p: Pt = [round(r() * s.w), round(r() * s.h)]
    if (inside(p, boundary) && distToEdge(p, boundary) > 2) continue
    if (water && inside(p, water)) continue
    trees.push(p)
  }
  for (const z of zones.filter((z) => z.type === 'park')) {
    const [x1, y1] = z.poly[0]
    const [x2, y2] = z.poly[2]
    for (let i = 0; i < Math.round(((x2 - x1) * (y2 - y1)) / 260); i++)
      trees.push([round(x1 + 5 + r() * (x2 - x1 - 10)), round(y1 + 5 + r() * (y2 - y1 - 10))])
  }

  return { w: s.w, h: s.h, boundary, water, roads, streetLabels, plots, zones, entrance, trees }
}
