// Чтение данных для страниц. Всё синхронно (better-sqlite3), запросы — доли миллисекунды.
import { db } from './db'
import type { Plan, Feature, Status } from './genplan'
import type { VillageSeed } from './villages'
import type { HouseSeed, ProgramSeed, Tour } from './seed-data'
import type { Pt } from './geo'

export type VillageContent = Omit<VillageSeed, 'plan'>
export type Geometry = Omit<Plan, 'plots'>

export interface Village extends VillageContent {
  id: number
  sort: number
  published: boolean
  geometry: Geometry
  tourData: Tour | null
  stats: VillageStats
}

export interface VillageStats {
  total: number
  free: number
  reserved: number
  sold: number
  priceFrom: number | null
  sotkiMin: number | null
  sotkiMax: number | null
  waterFree: number
}

export interface Plot {
  id: number
  villageId: number
  villageSlug: string
  num: number
  poly: Pt[]
  center: Pt
  areaM2: number
  sotki: number
  street: string // "Русское|English"
  features: Feature[]
  status: Status
  price: number
}

export interface House extends HouseSeed {
  id: number
}
export interface Program extends ProgramSeed {
  id: number
  active: boolean
}

type VRow = { id: number; slug: string; sort: number; published: number; content: string; plan: string; tour: string | null }
type PRow = {
  id: number; village_id: number; slug: string; num: number; poly: string; cx: number; cy: number
  area_m2: number; sotki: number; street: string; features: string; status: Status; price: number
}

function statsFor(villageId: number): VillageStats {
  const r = db()
    .prepare(
      `SELECT COUNT(*) total,
        SUM(status='free') free, SUM(status='reserved') reserved, SUM(status='sold') sold,
        MIN(CASE WHEN status='free' THEN price END) priceFrom,
        MIN(CASE WHEN status='free' THEN sotki END) sotkiMin,
        MAX(CASE WHEN status='free' THEN sotki END) sotkiMax,
        SUM(status='free' AND features LIKE '%"water"%') waterFree
       FROM plots WHERE village_id = ?`,
    )
    .get(villageId) as Record<string, number | null>
  return {
    total: r.total ?? 0,
    free: r.free ?? 0,
    reserved: r.reserved ?? 0,
    sold: r.sold ?? 0,
    priceFrom: r.priceFrom,
    sotkiMin: r.sotkiMin,
    sotkiMax: r.sotkiMax,
    waterFree: r.waterFree ?? 0,
  }
}

function toVillage(r: VRow): Village {
  const content = JSON.parse(r.content) as VillageContent
  return {
    ...content,
    id: r.id,
    slug: r.slug,
    sort: r.sort,
    published: !!r.published,
    geometry: JSON.parse(r.plan),
    tourData: r.tour ? JSON.parse(r.tour) : null,
    stats: statsFor(r.id),
  }
}

export function getVillages(opts: { all?: boolean } = {}): Village[] {
  const rows = db()
    .prepare(`SELECT * FROM villages ${opts.all ? '' : 'WHERE published = 1'} ORDER BY sort, id`)
    .all() as VRow[]
  return rows.map(toVillage)
}

export function getVillage(slug: string): Village | null {
  const r = db().prepare('SELECT * FROM villages WHERE slug = ?').get(slug) as VRow | undefined
  return r ? toVillage(r) : null
}

function toPlot(r: PRow): Plot {
  return {
    id: r.id,
    villageId: r.village_id,
    villageSlug: r.slug,
    num: r.num,
    poly: JSON.parse(r.poly),
    center: [r.cx, r.cy],
    areaM2: r.area_m2,
    sotki: r.sotki,
    street: r.street,
    features: JSON.parse(r.features),
    status: r.status,
    price: r.price,
  }
}

export function getPlots(villageId?: number): Plot[] {
  const sql = `SELECT p.*, v.slug FROM plots p JOIN villages v ON v.id = p.village_id
    ${villageId ? 'WHERE p.village_id = ?' : 'WHERE v.published = 1'} ORDER BY v.sort, p.num`
  const rows = (villageId ? db().prepare(sql).all(villageId) : db().prepare(sql).all()) as PRow[]
  return rows.map(toPlot)
}

export function getPlot(villageSlug: string, num: number): Plot | null {
  const r = db()
    .prepare('SELECT p.*, v.slug FROM plots p JOIN villages v ON v.id = p.village_id WHERE v.slug = ? AND p.num = ?')
    .get(villageSlug, num) as PRow | undefined
  return r ? toPlot(r) : null
}

export function getHouses(): House[] {
  return (db().prepare('SELECT id, content FROM houses ORDER BY sort, id').all() as { id: number; content: string }[]).map(
    (r) => ({ ...(JSON.parse(r.content) as HouseSeed), id: r.id }),
  )
}

export function getHouse(slug: string): House | null {
  const r = db().prepare('SELECT id, content FROM houses WHERE slug = ?').get(slug) as { id: number; content: string } | undefined
  return r ? { ...(JSON.parse(r.content) as HouseSeed), id: r.id } : null
}

export function getPrograms(opts: { all?: boolean } = {}): Program[] {
  return (
    db().prepare(`SELECT id, active, content FROM programs ${opts.all ? '' : 'WHERE active = 1'} ORDER BY sort, id`).all() as {
      id: number; active: number; content: string
    }[]
  ).map((r) => ({ ...(JSON.parse(r.content) as ProgramSeed), id: r.id, active: !!r.active }))
}

/** Сводка для главной: сколько всего свободных участков и от какой цены. */
export function getTotals() {
  return db()
    .prepare(
      `SELECT COUNT(*) total, SUM(p.status='free') free, MIN(CASE WHEN p.status='free' THEN p.price END) priceFrom,
        SUM(p.status='sold' AND p.features LIKE '%"house"%') homes
       FROM plots p JOIN villages v ON v.id = p.village_id WHERE v.published = 1`,
    )
    .get() as { total: number; free: number; priceFrom: number; homes: number }
}
