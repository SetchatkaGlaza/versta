// Заявки: валидация (чистая функция, покрыта тестами), сохранение, уведомление в Telegram, антиспам.
import { db } from './db'

export const LEAD_KINDS = ['viewing', 'plot', 'mortgage', 'callback', 'house'] as const
export type LeadKind = (typeof LEAD_KINDS)[number]

export interface LeadInput {
  kind: LeadKind
  name: string
  phone: string
  message: string | null
  villageSlug: string | null
  plotNum: number | null
  houseSlug: string | null
  payload: Record<string, unknown> | null
  lang: 'ru' | 'en'
  page: string | null
}

export type LeadErrors = Partial<Record<'name' | 'phone' | 'spam', true>>

export { normalizePhone, formatPhone } from './phone'
import { formatPhone, normalizePhone } from './phone'

const str = (v: FormDataEntryValue | null, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/**
 * Разбор формы. Ловушки для ботов: скрытое поле `website` должно остаться пустым,
 * а между открытием формы (`ts`) и отправкой должно пройти больше 2 секунд.
 */
export function parseLead(fd: FormData, now = Date.now()): { ok: true; lead: LeadInput } | { ok: false; errors: LeadErrors } {
  const errors: LeadErrors = {}
  if (str(fd.get('website'), 200)) errors.spam = true
  const ts = Number(fd.get('ts'))
  if (!Number.isFinite(ts) || now - ts < 2000 || now - ts > 1000 * 60 * 60 * 24) errors.spam = true

  const name = str(fd.get('name'), 80).replace(/\s+/g, ' ')
  if (name.length < 2 || !/\p{L}/u.test(name) || /https?:|www\./i.test(name)) errors.name = true
  const phone = normalizePhone(str(fd.get('phone'), 40))
  if (!phone) errors.phone = true
  if (Object.keys(errors).length) return { ok: false, errors }

  const kind = str(fd.get('kind'), 20) as LeadKind
  const slug = (k: string) => {
    const v = str(fd.get(k), 60)
    return /^[a-z0-9-]{2,60}$/.test(v) ? v : null
  }
  let payload: Record<string, unknown> | null = null
  try {
    const raw = str(fd.get('payload'), 2000)
    if (raw) {
      const p = JSON.parse(raw)
      if (p && typeof p === 'object' && !Array.isArray(p)) payload = p
    }
  } catch {
    payload = null
  }
  const plotNum = Number(fd.get('plot'))
  const lang = fd.get('lang') === 'en' ? 'en' : 'ru'
  const page = str(fd.get('page'), 200)

  return {
    ok: true,
    lead: {
      kind: LEAD_KINDS.includes(kind) ? kind : 'callback',
      name,
      phone: phone!,
      message: str(fd.get('message'), 1000) || null,
      villageSlug: slug('village'),
      plotNum: Number.isInteger(plotNum) && plotNum > 0 && plotNum < 10000 ? plotNum : null,
      houseSlug: slug('house'),
      payload,
      lang,
      page: page.startsWith('/') ? page : null,
    },
  }
}

// --- антиспам по IP: не больше 5 заявок за 10 минут ---
const hits = new Map<string, number[]>()
export function rateLimited(ip: string, now = Date.now(), limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs)
  if (list.length >= limit) {
    hits.set(ip, list)
    return true
  }
  list.push(now)
  hits.set(ip, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  return false
}

export function saveLead(l: LeadInput): number {
  const d = db()
  const village = l.villageSlug
    ? (d.prepare('SELECT id, content FROM villages WHERE slug = ?').get(l.villageSlug) as { id: number; content: string } | undefined)
    : undefined
  const plot =
    village && l.plotNum
      ? (d.prepare('SELECT id FROM plots WHERE village_id = ? AND num = ?').get(village.id, l.plotNum) as { id: number } | undefined)
      : undefined
  const house = l.houseSlug ? (d.prepare('SELECT id FROM houses WHERE slug = ?').get(l.houseSlug) as { id: number } | undefined) : undefined
  const r = d
    .prepare(
      `INSERT INTO leads (kind, name, phone, message, village_id, plot_id, house_id, payload, lang, page)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(l.kind, l.name, l.phone, l.message, village?.id ?? null, plot?.id ?? null, house?.id ?? null, l.payload ? JSON.stringify(l.payload) : null, l.lang, l.page)
  return Number(r.lastInsertRowid)
}

const KIND_RU: Record<LeadKind, string> = {
  viewing: 'Просмотр',
  plot: 'Участок',
  mortgage: 'Ипотека',
  callback: 'Обратный звонок',
  house: 'Дом',
}

export function leadText(l: LeadInput, id: number, villageName?: string): string {
  const lines = [
    `🏡 Заявка №${id}: ${KIND_RU[l.kind]}`,
    `👤 ${l.name}`,
    `📞 ${formatPhone(l.phone)}`,
    villageName ? `📍 ${villageName}${l.plotNum ? `, участок № ${l.plotNum}` : ''}` : '',
    l.houseSlug ? `🏠 Проект: ${l.houseSlug}` : '',
    l.payload?.monthly ? `💳 Платёж ${Number(l.payload.monthly).toLocaleString('ru-RU')} ₽/мес` : '',
    l.message ? `💬 ${l.message}` : '',
    l.lang === 'en' ? '🌐 EN' : '',
  ]
  return lines.filter(Boolean).join('\n')
}

/** Уведомление менеджеру. Без токена молча пропускаем — заявка всё равно в админке. */
export async function notifyTelegram(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chat = process.env.TELEGRAM_CHAT_ID
  if (!token || !chat) return false
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    })
    return r.ok
  } catch {
    return false
  }
}
