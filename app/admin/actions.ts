'use server'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { checkCredentials, COOKIE, createSession, loginLimited, resetLoginLimit, SESSION_DAYS, verifySession } from '@/lib/auth'
import * as A from '@/lib/admin'
import type { Status } from '@/lib/genplan'

async function guard() {
  const c = await cookies()
  if (!verifySession(c.get(COOKIE)?.value)) redirect('/admin/login')
}
/** Публичные страницы динамические, но клиентский роутер мог закэшировать их — сбрасываем. */
const refresh = () => revalidatePath('/', 'layout')

export type Result = { ok: true; msg?: string } | { ok: false; error: string }
const fail = (e: unknown): Result => ({ ok: false, error: e instanceof Error ? e.message : 'error' })

export async function login(_: unknown, fd: FormData): Promise<{ error?: string }> {
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0].trim() || 'local'
  if (loginLimited(ip)) return { error: 'Слишком много попыток. Подождите 15 минут.' }
  if (!checkCredentials(String(fd.get('user') ?? ''), String(fd.get('password') ?? ''))) return { error: 'Неверный логин или пароль' }
  resetLoginLimit(ip)
  const c = await cookies()
  c.set(COOKIE, createSession(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && (process.env.PUBLIC_URL ?? '').startsWith('https'),
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  })
  const next = String(fd.get('next') ?? '')
  redirect(next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin')
}

export async function logout() {
  ;(await cookies()).delete(COOKIE)
  redirect('/admin/login')
}

export async function savePlot(id: number, patch: { status?: Status; price?: number }): Promise<Result> {
  await guard()
  try {
    const n = A.updatePlot(id, patch)
    refresh()
    return { ok: true, msg: n ? 'Сохранено' : 'Без изменений' }
  } catch (e) {
    return fail(e)
  }
}

export async function reprice(villageId: number, pct: number): Promise<Result> {
  await guard()
  try {
    const n = A.repriceFree(villageId, pct)
    refresh()
    return { ok: true, msg: `Переоценено участков: ${n}` }
  } catch (e) {
    return fail(e)
  }
}

export async function saveVillage(id: number, patch: A.VillagePatch): Promise<Result> {
  await guard()
  try {
    A.updateVillage(id, patch)
    refresh()
    return { ok: true, msg: 'Посёлок сохранён' }
  } catch (e) {
    return fail(e)
  }
}

export async function saveHouse(id: number, patch: A.HousePatch): Promise<Result> {
  await guard()
  try {
    A.updateHouse(id, patch)
    refresh()
    return { ok: true, msg: 'Сохранено' }
  } catch (e) {
    return fail(e)
  }
}

export async function saveProgram(id: number, patch: A.ProgramPatch): Promise<Result> {
  await guard()
  try {
    A.updateProgram(id, patch)
    refresh()
    return { ok: true, msg: 'Сохранено' }
  } catch (e) {
    return fail(e)
  }
}

export async function moveLead(id: number, status: A.LeadStatus): Promise<Result> {
  await guard()
  try {
    A.setLeadStatus(id, status)
    revalidatePath('/admin', 'layout')
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

export async function noteLead(id: number, note: string): Promise<Result> {
  await guard()
  A.setLeadNote(id, note)
  return { ok: true, msg: 'Заметка сохранена' }
}

export async function reserveLead(id: number): Promise<Result> {
  await guard()
  const ok = A.reserveFromLead(id)
  if (ok) refresh()
  return ok ? { ok: true, msg: 'Участок забронирован' } : { ok: false, error: 'Участок уже не свободен' }
}
