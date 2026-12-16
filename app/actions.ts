'use server'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { leadText, notifyTelegram, parseLead, rateLimited, saveLead, type LeadErrors } from '@/lib/leads'

export type LeadState = { ok?: boolean; errors?: LeadErrors; server?: boolean; id?: number }

export async function submitLead(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const parsed = parseLead(fd)
  if (!parsed.ok) return { errors: parsed.errors }
  const h = await headers()
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'local'
  if (rateLimited(ip)) return { errors: { spam: true } }
  try {
    const id = saveLead(parsed.lead)
    const v = parsed.lead.villageSlug
      ? (db().prepare('SELECT content FROM villages WHERE slug = ?').get(parsed.lead.villageSlug) as { content: string } | undefined)
      : undefined
    const vname = v ? (JSON.parse(v.content).name?.ru as string) : undefined
    await notifyTelegram(leadText(parsed.lead, id, vname))
    db().prepare("UPDATE leads SET notified = datetime('now') WHERE id = ? AND ? = 1").run(id, process.env.TELEGRAM_BOT_TOKEN ? 1 : 0)
    revalidatePath('/admin', 'layout')
    return { ok: true, id }
  } catch (e) {
    console.error('lead', e)
    return { server: true }
  }
}
