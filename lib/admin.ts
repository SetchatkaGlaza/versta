// Операции админки над базой. Без React и Next — чтобы покрыть тестами.
import { db } from './db'
import type { Status } from './genplan'
import type { L10n } from './villages'
import type { VillageContent } from './data'
import type { HouseSeed, ProgramSeed } from './seed-data'

export const LEAD_STATUSES = ['new', 'work', 'viewing', 'deal', 'lost'] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]
const PLOT_STATUSES: Status[] = ['free', 'reserved', 'sold']

const tx = <T>(fn: () => T): T => db().transaction(fn)()

// ───────── участки ─────────

export interface PlotPatch {
  status?: Status
  price?: number
}

/** Меняет статус/цену участка и пишет каждое изменение в журнал. Возвращает число изменённых полей. */
export function updatePlot(id: number, patch: PlotPatch): number {
  return tx(() => {
    const cur = db().prepare('SELECT status, price FROM plots WHERE id = ?').get(id) as { status: Status; price: number } | undefined
    if (!cur) throw new Error('plot not found')
    let n = 0
    const log = db().prepare('INSERT INTO plot_log (plot_id, field, old, new) VALUES (?, ?, ?, ?)')
    if (patch.status && patch.status !== cur.status) {
      if (!PLOT_STATUSES.includes(patch.status)) throw new Error('bad status')
      db().prepare("UPDATE plots SET status = ?, updated_at = datetime('now') WHERE id = ?").run(patch.status, id)
      log.run(id, 'status', cur.status, patch.status)
      n++
    }
    if (patch.price != null && Math.round(patch.price) !== cur.price) {
      const price = Math.round(patch.price)
      if (!(price >= 10_000 && price <= 1_000_000_000)) throw new Error('bad price')
      db().prepare("UPDATE plots SET price = ?, updated_at = datetime('now') WHERE id = ?").run(price, id)
      log.run(id, 'price', String(cur.price), String(price))
      n++
    }
    return n
  })
}

/** Массовая переоценка свободных участков посёлка на pct процентов, с округлением до step рублей. */
export function repriceFree(villageId: number, pct: number, step = 10_000): number {
  if (!Number.isFinite(pct) || pct < -50 || pct > 100 || pct === 0) throw new Error('bad pct')
  return tx(() => {
    const rows = db().prepare("SELECT id, price FROM plots WHERE village_id = ? AND status = 'free'").all(villageId) as { id: number; price: number }[]
    for (const r of rows) updatePlot(r.id, { price: Math.max(step, Math.round((r.price * (1 + pct / 100)) / step) * step) })
    return rows.length
  })
}

export interface LogRow {
  id: number
  at: string
  field: 'status' | 'price'
  old: string
  new: string
  num: number
  village: string
  slug: string
}

export function getPlotLog(opts: { villageId?: number; plotId?: number; limit?: number } = {}): LogRow[] {
  const where: string[] = []
  const args: number[] = []
  if (opts.villageId) (where.push('p.village_id = ?'), args.push(opts.villageId))
  if (opts.plotId) (where.push('l.plot_id = ?'), args.push(opts.plotId))
  const rows = db()
    .prepare(
      `SELECT l.id, l.at, l.field, l.old, l.new, p.num, v.slug, v.content
       FROM plot_log l JOIN plots p ON p.id = l.plot_id JOIN villages v ON v.id = p.village_id
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY l.id DESC LIMIT ?`,
    )
    .all(...args, opts.limit ?? 30) as (Omit<LogRow, 'village'> & { content: string })[]
  return rows.map(({ content, ...r }) => ({ ...r, village: (JSON.parse(content) as VillageContent).name.ru }))
}

// ───────── посёлки ─────────

export interface VillagePatch {
  name?: L10n
  tagline?: L10n
  about?: L10n
  stage?: VillageContent['stage']
  year?: number
  km?: number
  minutes?: number
  gas?: boolean | 'soon'
  mortgage?: VillageContent['mortgage']
  published?: boolean
}

export function updateVillage(id: number, patch: VillagePatch): void {
  tx(() => {
    const row = db().prepare('SELECT content FROM villages WHERE id = ?').get(id) as { content: string } | undefined
    if (!row) throw new Error('village not found')
    const c = JSON.parse(row.content) as VillageContent
    const l10n = (v?: L10n) => v && v.ru.trim() && v.en.trim() ? { ru: v.ru.trim(), en: v.en.trim() } : undefined
    const next: VillageContent = {
      ...c,
      name: l10n(patch.name) ?? c.name,
      tagline: l10n(patch.tagline) ?? c.tagline,
      about: l10n(patch.about) ?? c.about,
      stage: patch.stage && ['selling', 'building', 'done'].includes(patch.stage) ? patch.stage : c.stage,
      year: patch.year && patch.year > 2000 && patch.year < 2100 ? Math.round(patch.year) : c.year,
      km: patch.km && patch.km > 0 && patch.km < 300 ? patch.km : c.km,
      minutes: patch.minutes && patch.minutes > 0 && patch.minutes < 600 ? Math.round(patch.minutes) : c.minutes,
      comms: patch.gas === undefined ? c.comms : { ...c.comms, gas: patch.gas },
      mortgage: patch.mortgage ? patch.mortgage.filter((m) => ['family', 'rural', 'it', 'market'].includes(m)) : c.mortgage,
    }
    db().prepare('UPDATE villages SET content = ? WHERE id = ?').run(JSON.stringify(next), id)
    if (patch.published !== undefined) db().prepare('UPDATE villages SET published = ? WHERE id = ?').run(patch.published ? 1 : 0, id)
  })
}

// ───────── дома и программы ─────────

export type HousePatch = Partial<Pick<HouseSeed, 'price' | 'days' | 'plotMin' | 'area' | 'name' | 'lead'>>

export function updateHouse(id: number, patch: HousePatch): void {
  tx(() => {
    const row = db().prepare('SELECT content FROM houses WHERE id = ?').get(id) as { content: string } | undefined
    if (!row) throw new Error('house not found')
    const c = JSON.parse(row.content) as HouseSeed
    const pos = (v: number | undefined, max: number) => (v != null && v > 0 && v <= max ? v : undefined)
    const next: HouseSeed = {
      ...c,
      price: pos(patch.price, 500_000_000) ? Math.round(patch.price!) : c.price,
      days: pos(patch.days, 3650) ? Math.round(patch.days!) : c.days,
      plotMin: pos(patch.plotMin, 200) ?? c.plotMin,
      area: pos(patch.area, 2000) ?? c.area,
      name: patch.name?.ru.trim() && patch.name.en.trim() ? patch.name : c.name,
      lead: patch.lead?.ru.trim() && patch.lead.en.trim() ? patch.lead : c.lead,
    }
    db().prepare('UPDATE houses SET content = ? WHERE id = ?').run(JSON.stringify(next), id)
  })
}

export type ProgramPatch = Partial<Pick<ProgramSeed, 'rate' | 'minDown' | 'maxLoan' | 'maxYears'>> & { active?: boolean }

export function updateProgram(id: number, patch: ProgramPatch): void {
  tx(() => {
    const row = db().prepare('SELECT content FROM programs WHERE id = ?').get(id) as { content: string } | undefined
    if (!row) throw new Error('program not found')
    const c = JSON.parse(row.content) as ProgramSeed
    const inRange = (v: number | undefined, lo: number, hi: number) => (v != null && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined)
    const next: ProgramSeed = {
      ...c,
      rate: inRange(patch.rate, 0.1, 40) ?? c.rate,
      minDown: inRange(patch.minDown, 0, 90) ?? c.minDown,
      maxLoan: inRange(patch.maxLoan, 100_000, 1_000_000_000) ?? c.maxLoan,
      maxYears: inRange(patch.maxYears, 1, 40) ?? c.maxYears,
    }
    db().prepare('UPDATE programs SET content = ? WHERE id = ?').run(JSON.stringify(next), id)
    if (patch.active !== undefined) db().prepare('UPDATE programs SET active = ? WHERE id = ?').run(patch.active ? 1 : 0, id)
  })
}

// ───────── заявки ─────────

export interface LeadRow {
  id: number
  createdAt: string
  kind: string
  name: string
  phone: string
  message: string | null
  payload: Record<string, unknown> | null
  lang: string
  page: string | null
  status: LeadStatus
  note: string | null
  notified: string | null
  village: string | null
  villageSlug: string | null
  plotNum: number | null
  plotPrice: number | null
  house: string | null
}

export function getLeads(opts: { limit?: number } = {}): LeadRow[] {
  const rows = db()
    .prepare(
      `SELECT l.*, v.slug vslug, v.content vcontent, p.num pnum, p.price pprice, h.content hcontent
       FROM leads l
       LEFT JOIN plots p ON p.id = l.plot_id
       LEFT JOIN villages v ON v.id = COALESCE(l.village_id, p.village_id)
       LEFT JOIN houses h ON h.id = l.house_id
       ORDER BY l.created_at DESC, l.id DESC LIMIT ?`,
    )
    .all(opts.limit ?? 500) as Record<string, string | number | null>[]
  return rows.map((r) => ({
    id: r.id as number,
    createdAt: r.created_at as string,
    kind: r.kind as string,
    name: r.name as string,
    phone: r.phone as string,
    message: r.message as string | null,
    payload: r.payload ? JSON.parse(r.payload as string) : null,
    lang: r.lang as string,
    page: r.page as string | null,
    status: r.status as LeadStatus,
    note: r.note as string | null,
    notified: r.notified as string | null,
    village: r.vcontent ? (JSON.parse(r.vcontent as string) as VillageContent).name.ru : null,
    villageSlug: r.vslug as string | null,
    plotNum: r.pnum as number | null,
    plotPrice: r.pprice as number | null,
    house: r.hcontent ? (JSON.parse(r.hcontent as string) as HouseSeed).name.ru : null,
  }))
}

export function setLeadStatus(id: number, status: LeadStatus): void {
  if (!LEAD_STATUSES.includes(status)) throw new Error('bad status')
  const r = db().prepare('UPDATE leads SET status = ? WHERE id = ?').run(status, id)
  if (!r.changes) throw new Error('lead not found')
}

export function setLeadNote(id: number, note: string): void {
  db().prepare('UPDATE leads SET note = ? WHERE id = ?').run(note.trim().slice(0, 2000) || null, id)
}

/** Бронь из заявки: участок из заявки переводится в «бронь», заявка — в работу. */
export function reserveFromLead(id: number): boolean {
  return tx(() => {
    const l = db().prepare('SELECT plot_id FROM leads WHERE id = ?').get(id) as { plot_id: number | null } | undefined
    if (!l?.plot_id) return false
    const p = db().prepare('SELECT status FROM plots WHERE id = ?').get(l.plot_id) as { status: Status }
    if (p.status !== 'free') return false
    updatePlot(l.plot_id, { status: 'reserved' })
    db().prepare("UPDATE leads SET status = CASE WHEN status = 'new' THEN 'work' ELSE status END WHERE id = ?").run(id)
    return true
  })
}

// ───────── сводка ─────────

export function getDashboard() {
  const d = db()
  const leads = d
    .prepare(
      `SELECT COUNT(*) total, SUM(status='new') fresh, SUM(created_at >= datetime('now','-7 days')) week,
        SUM(status='deal') deals FROM leads`,
    )
    .get() as { total: number; fresh: number; week: number; deals: number }
  const byKind = d.prepare('SELECT kind, COUNT(*) n FROM leads GROUP BY kind ORDER BY n DESC').all() as { kind: string; n: number }[]
  const daily = d
    .prepare(
      `SELECT date(created_at) day, COUNT(*) n FROM leads WHERE created_at >= date('now','-13 days') GROUP BY day ORDER BY day`,
    )
    .all() as { day: string; n: number }[]
  const plots = d
    .prepare(
      `SELECT SUM(status='free') free, SUM(status='reserved') reserved, SUM(status='sold') sold,
        SUM(CASE WHEN status='sold' THEN price END) soldSum, SUM(CASE WHEN status!='sold' THEN price END) stockSum FROM plots`,
    )
    .get() as { free: number; reserved: number; sold: number; soldSum: number; stockSum: number }
  return { leads, byKind, daily, plots }
}
