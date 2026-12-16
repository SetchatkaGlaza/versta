// Геометрия генплана: всё в метрах, ось Y вниз (как в SVG).

export type Pt = [number, number]

/** Детерминированный генератор случайных чисел (mulberry32): один и тот же посёлок всегда строится одинаково. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Площадь многоугольника (формула шнурования), м². */
export function area(poly: Pt[]): number {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}

/** Центр масс многоугольника — туда ставим номер участка. */
export function centroid(poly: Pt[]): Pt {
  let cx = 0
  let cy = 0
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    const f = x1 * y2 - x2 * y1
    cx += (x1 + x2) * f
    cy += (y1 + y2) * f
    a += f
  }
  if (Math.abs(a) < 1e-9) {
    const n = poly.length
    return [poly.reduce((s, p) => s + p[0], 0) / n, poly.reduce((s, p) => s + p[1], 0) / n]
  }
  return [cx / (3 * a), cy / (3 * a)]
}

/** Точка внутри многоугольника (луч вправо). */
export function inside(p: Pt, poly: Pt[]): boolean {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** Расстояние от точки до отрезка. */
function distSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

/** Расстояние от точки до границы многоугольника. */
export function distToEdge(p: Pt, poly: Pt[]): number {
  let d = Infinity
  for (let i = 0; i < poly.length; i++) d = Math.min(d, distSeg(p, poly[i], poly[(i + 1) % poly.length]))
  return d
}

/** Плавный «органический» контур: окружность/эллипс с шумом по радиусу. */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, wobble = 0.08, n = 28): Pt[] {
  const r = rng(seed)
  const k1 = r() * Math.PI * 2
  const k2 = r() * Math.PI * 2
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    const f = 1 + wobble * (Math.sin(3 * t + k1) * 0.6 + Math.sin(5 * t + k2) * 0.4)
    out.push([round(cx + Math.cos(t) * rx * f), round(cy + Math.sin(t) * ry * f)])
  }
  return out
}

/** Скруглённый прямоугольник (суперэллипс) с лёгкой неровностью — контур посёлка заполняется кварталами без пустых углов. */
export function squircle(cx: number, cy: number, rx: number, ry: number, seed: number, wobble = 0.05, n = 4, pts = 48): Pt[] {
  const r = rng(seed)
  const k1 = r() * Math.PI * 2
  const k2 = r() * Math.PI * 2
  const out: Pt[] = []
  for (let i = 0; i < pts; i++) {
    const t = (i / pts) * Math.PI * 2
    const c = Math.cos(t)
    const s = Math.sin(t)
    const f = 1 + wobble * (Math.sin(2 * t + k1) * 0.6 + Math.sin(3 * t + k2) * 0.4)
    out.push([
      round(cx + Math.sign(c) * Math.abs(c) ** (2 / n) * rx * f),
      round(cy + Math.sign(s) * Math.abs(s) ** (2 / n) * ry * f),
    ])
  }
  return out
}

export const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d

/** Сглаженный путь SVG через точки замкнутого контура (Catmull-Rom → кривые Безье). */
export function smoothPath(pts: Pt[]): string {
  const n = pts.length
  if (n < 3) return ''
  const p = (i: number) => pts[(i + n) % n]
  let d = `M${p(0)[0]},${p(0)[1]}`
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1)
    const p1 = p(i)
    const p2 = p(i + 1)
    const p3 = p(i + 2)
    const c1: Pt = [round(p1[0] + (p2[0] - p0[0]) / 6), round(p1[1] + (p2[1] - p0[1]) / 6)]
    const c2: Pt = [round(p2[0] - (p3[0] - p1[0]) / 6), round(p2[1] - (p3[1] - p1[1]) / 6)]
    d += `C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`
  }
  return d + 'Z'
}

export const polyPath = (poly: Pt[]) => 'M' + poly.map((p) => `${p[0]},${p[1]}`).join('L') + 'Z'
