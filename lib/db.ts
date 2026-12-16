// База SQLite: один файл в DATA_DIR. При первом открытии создаёт таблицы и заполняет демо-данными.
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { buildPlan } from './genplan'
import { VILLAGES } from './villages'
import { HOUSES, PROGRAMS, DEMO_LEADS, TOURS } from './seed-data'

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS villages (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  content TEXT NOT NULL,      -- JSON: названия, тексты RU/EN, коммуникации, координаты, галерея
  plan TEXT NOT NULL,         -- JSON: контур, улицы, зоны, деревья (геометрия генплана)
  tour TEXT                   -- JSON: сцены тура 360° или NULL
);
CREATE TABLE IF NOT EXISTS plots (
  id INTEGER PRIMARY KEY,
  village_id INTEGER NOT NULL REFERENCES villages(id) ON DELETE CASCADE,
  num INTEGER NOT NULL,
  poly TEXT NOT NULL,
  cx REAL NOT NULL,
  cy REAL NOT NULL,
  area_m2 REAL NOT NULL,
  sotki REAL NOT NULL,
  street TEXT NOT NULL,
  features TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('free','reserved','sold')),
  price INTEGER NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (village_id, num)
);
CREATE INDEX IF NOT EXISTS plots_village ON plots(village_id, status);
CREATE TABLE IF NOT EXISTS houses (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  content TEXT NOT NULL       -- JSON: название, площадь, этажи, материал, цена, сроки, тексты RU/EN
);
CREATE TABLE IF NOT EXISTS programs (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  content TEXT NOT NULL       -- JSON: ставка, взнос, лимит, срок, условия RU/EN
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  kind TEXT NOT NULL,         -- viewing | plot | mortgage | callback | house
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT,
  village_id INTEGER,
  plot_id INTEGER,
  house_id INTEGER,
  payload TEXT,               -- JSON: расчёт ипотеки, дата просмотра и т.п.
  lang TEXT NOT NULL DEFAULT 'ru',
  page TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','work','viewing','deal','lost')),
  note TEXT,
  notified TEXT
);
CREATE INDEX IF NOT EXISTS leads_status ON leads(status, created_at);
CREATE TABLE IF NOT EXISTS plot_log (
  id INTEGER PRIMARY KEY,
  plot_id INTEGER NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  field TEXT NOT NULL,
  old TEXT,
  new TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`

type DB = Database.Database
const g = globalThis as unknown as { __verstaDb?: DB }

export function db(): DB {
  if (g.__verstaDb) return g.__verstaDb
  fs.mkdirSync(DATA_DIR, { recursive: true })
  const d = new Database(path.join(DATA_DIR, 'versta.sqlite'))
  d.pragma('journal_mode = WAL')
  d.pragma('foreign_keys = ON')
  d.pragma('busy_timeout = 3000')
  d.exec(SCHEMA)
  const n = d.prepare('SELECT COUNT(*) AS n FROM villages').get() as { n: number }
  if (!n.n && process.env.DEMO_MODE !== '0') seed(d)
  g.__verstaDb = d
  return d
}

/** Демо-данные: посёлки с генпланами, проекты домов, программы ипотеки, несколько заявок. */
export function seed(d: DB) {
  const tx = d.transaction(() => {
    const insV = d.prepare('INSERT INTO villages (slug, sort, content, plan, tour) VALUES (?, ?, ?, ?, ?)')
    const insP = d.prepare(
      'INSERT INTO plots (village_id, num, poly, cx, cy, area_m2, sotki, street, features, status, price) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    )
    VILLAGES.forEach((v, i) => {
      const { plan: spec, ...content } = v
      const plan = buildPlan(spec)
      const { plots, ...geometry } = plan
      const tour = TOURS[v.slug] ?? null
      const id = insV.run(v.slug, i, JSON.stringify(content), JSON.stringify(geometry), tour ? JSON.stringify(tour) : null)
        .lastInsertRowid as number
      for (const p of plots)
        insP.run(id, p.num, JSON.stringify(p.poly), p.center[0], p.center[1], p.areaM2, p.sotki, p.street, JSON.stringify(p.features), p.status, p.price)
    })
    const insH = d.prepare('INSERT INTO houses (slug, sort, content) VALUES (?, ?, ?)')
    HOUSES.forEach((h, i) => insH.run(h.slug, i, JSON.stringify(h)))
    const insM = d.prepare('INSERT INTO programs (code, sort, content) VALUES (?, ?, ?)')
    PROGRAMS.forEach((p, i) => insM.run(p.code, i, JSON.stringify(p)))
    const insL = d.prepare(
      `INSERT INTO leads (created_at, kind, name, phone, message, village_id, plot_id, payload, lang, page, status)
       VALUES (datetime('now', ?), ?, ?, ?, ?, (SELECT id FROM villages WHERE slug = ?),
       (SELECT p.id FROM plots p JOIN villages v ON v.id = p.village_id WHERE v.slug = ? AND p.num = ?), ?, ?, ?, ?)`,
    )
    for (const l of DEMO_LEADS)
      insL.run(l.ago, l.kind, l.name, l.phone, l.message ?? null, l.village ?? null, l.village ?? null, l.plot ?? null,
        l.payload ? JSON.stringify(l.payload) : null, l.lang ?? 'ru', l.page ?? null, l.status)
  })
  tx()
}

export function setting(key: string): string | null {
  const r = db().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  return r?.value ?? null
}

export function setSetting(key: string, value: string) {
  db().prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value)
}

export const dataDir = () => DATA_DIR
