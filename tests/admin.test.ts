import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// отдельная временная база: DATA_DIR читается при импорте lib/db
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'versta-test-'))
process.env.DATA_DIR = dir
process.env.DEMO_MODE = '1'

type Admin = typeof import('../lib/admin')
type Data = typeof import('../lib/data')
let A: Admin
let D: Data

beforeAll(async () => {
  A = await import('../lib/admin')
  D = await import('../lib/data')
})
afterAll(() => {
  ;(globalThis as { __verstaDb?: { close(): void } }).__verstaDb?.close()
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('auth', async () => {
  const auth = await import('../lib/auth')
  it('demo password works only in demo mode', () => {
    expect(auth.checkCredentials('admin', 'demo12345')).toBe(true)
    expect(auth.checkCredentials(' Admin ', 'demo12345')).toBe(true)
    expect(auth.checkCredentials('admin', 'demo1234')).toBe(false)
    expect(auth.checkCredentials('root', 'demo12345')).toBe(false)
    process.env.DEMO_MODE = '0'
    expect(auth.checkCredentials('admin', 'demo12345')).toBe(false)
    process.env.ADMIN_PASSWORD = 's3cret-pass'
    expect(auth.checkCredentials('admin', 's3cret-pass')).toBe(true)
    delete process.env.ADMIN_PASSWORD
    process.env.DEMO_MODE = '1'
  })
  it('session token is signed and expires', () => {
    const now = Date.now()
    const tok = auth.createSession(now)
    expect(auth.verifySession(tok, now + 1000)).toBe(true)
    expect(auth.verifySession(tok, now + 8 * 864e5)).toBe(false)
    const [exp, sig] = tok.split('.')
    expect(auth.verifySession(`${Number(exp) + 1e9}.${sig}`, now)).toBe(false)
    expect(auth.verifySession('garbage', now)).toBe(false)
    expect(auth.verifySession(undefined, now)).toBe(false)
  })
  it('limits login attempts per ip', () => {
    const t = Date.now()
    for (let i = 0; i < 8; i++) expect(auth.loginLimited('1.2.3.4', t + i)).toBe(false)
    expect(auth.loginLimited('1.2.3.4', t + 9)).toBe(true)
    expect(auth.loginLimited('5.6.7.8', t + 9)).toBe(false)
    expect(auth.loginLimited('1.2.3.4', t + 16 * 60 * 1000)).toBe(false)
  })
})

describe('plots', () => {
  it('updates status and price with a log entry per field', () => {
    const v = D.getVillage('molochnoe-pole')!
    const p = D.getPlots(v.id).find((x) => x.status === 'free')!
    const before = v.stats.free
    expect(A.updatePlot(p.id, { status: 'reserved', price: p.price + 50_000 })).toBe(2)
    expect(A.updatePlot(p.id, { status: 'reserved' })).toBe(0)
    const log = A.getPlotLog({ plotId: p.id })
    expect(log.map((l) => l.field).sort()).toEqual(['price', 'status'])
    expect(log.find((l) => l.field === 'status')).toMatchObject({ old: 'free', new: 'reserved', num: p.num, village: 'Молочное поле' })
    expect(D.getVillage('molochnoe-pole')!.stats.free).toBe(before - 1)
  })
  it('rejects bad values', () => {
    const p = D.getPlots()[0]
    expect(() => A.updatePlot(p.id, { price: 5 })).toThrow()
    expect(() => A.updatePlot(p.id, { status: 'gone' as never })).toThrow()
    expect(() => A.updatePlot(999_999, { price: 1e6 })).toThrow()
  })
  it('reprices only free plots, rounded', () => {
    const v = D.getVillage('semenkovo-park')!
    const before = new Map(D.getPlots(v.id).map((p) => [p.id, p]))
    const n = A.repriceFree(v.id, 5)
    expect(n).toBe(v.stats.free)
    for (const p of D.getPlots(v.id)) {
      const b = before.get(p.id)!
      if (b.status === 'free') {
        expect(p.price % 10_000).toBe(0)
        expect(Math.abs(p.price - b.price * 1.05)).toBeLessThanOrEqual(5_000)
      } else expect(p.price).toBe(b.price)
    }
    expect(() => A.repriceFree(v.id, 0)).toThrow()
    expect(() => A.repriceFree(v.id, 500)).toThrow()
  })
})

describe('content', () => {
  it('edits a village and hides it from the public list', () => {
    const v = D.getVillage('lostinskaya-roshcha')!
    A.updateVillage(v.id, { tagline: { ru: ' Новый слоган ', en: 'New tagline' }, gas: 'soon', stage: 'bogus' as never, published: false })
    const w = D.getVillage('lostinskaya-roshcha')!
    expect(w.tagline).toEqual({ ru: 'Новый слоган', en: 'New tagline' })
    expect(w.comms.gas).toBe('soon')
    expect(w.stage).toBe(v.stage)
    expect(D.getVillages().some((x) => x.slug === v.slug)).toBe(false)
    expect(D.getVillages({ all: true }).some((x) => x.slug === v.slug)).toBe(true)
    A.updateVillage(v.id, { tagline: { ru: '', en: 'x' }, published: true })
    expect(D.getVillage('lostinskaya-roshcha')!.tagline.ru).toBe('Новый слоган')
  })
  it('edits houses and programs within limits', () => {
    const h = D.getHouse('kedr-112')!
    A.updateHouse(h.id, { price: 9_100_000, days: -3 })
    expect(D.getHouse('kedr-112')).toMatchObject({ price: 9_100_000, days: h.days })
    const pr = D.getPrograms().find((p) => p.code === 'market')!
    A.updateProgram(pr.id, { rate: 16.5, maxYears: 99, active: false })
    expect(D.getPrograms().some((p) => p.code === 'market')).toBe(false)
    const after = D.getPrograms({ all: true }).find((p) => p.code === 'market')!
    expect(after).toMatchObject({ rate: 16.5, maxYears: pr.maxYears, active: false })
  })
})

describe('leads', () => {
  it('moves leads across the board and reserves the plot', async () => {
    const { saveLead } = await import('../lib/leads')
    const v = D.getVillage('prilutskie-sady')!
    const plot = D.getPlots(v.id).find((p) => p.status === 'free')!
    const id = saveLead({ kind: 'plot', name: 'Тест', phone: '+79001112233', message: null, villageSlug: v.slug, plotNum: plot.num, houseSlug: null, payload: null, lang: 'ru', page: null })
    const lead = A.getLeads().find((l) => l.id === id)!
    expect(lead).toMatchObject({ status: 'new', village: 'Прилуцкие сады', plotNum: plot.num })
    expect(A.reserveFromLead(id)).toBe(true)
    expect(A.reserveFromLead(id)).toBe(false) // уже в брони
    expect(D.getPlot(v.slug, plot.num)!.status).toBe('reserved')
    expect(A.getLeads().find((l) => l.id === id)!.status).toBe('work')
    A.setLeadStatus(id, 'deal')
    A.setLeadNote(id, '  договор в пятницу  ')
    expect(A.getLeads().find((l) => l.id === id)).toMatchObject({ status: 'deal', note: 'договор в пятницу' })
    expect(() => A.setLeadStatus(id, 'won' as never)).toThrow()
    const d = A.getDashboard()
    expect(d.leads.total).toBeGreaterThan(0)
    expect(d.plots.free + d.plots.reserved + d.plots.sold).toBe(439)
  })
})
