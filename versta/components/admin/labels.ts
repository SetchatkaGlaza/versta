export const KIND_LABEL: Record<string, string> = {
  viewing: 'Просмотр',
  plot: 'Участок',
  mortgage: 'Ипотека',
  callback: 'Звонок',
  house: 'Дом',
}

export const STATUS_LABEL: Record<string, string> = {
  new: 'Новые',
  work: 'В работе',
  viewing: 'Просмотр назначен',
  deal: 'Сделка',
  lost: 'Отказ',
}

/** «5 мин назад» для времени из SQLite (UTC, без зоны). */
export function ago(sqlTime: string, now = Date.now()): string {
  const t = new Date(sqlTime.replace(' ', 'T') + 'Z').getTime()
  const m = Math.max(0, Math.round((now - t) / 60000))
  if (m < 1) return 'только что'
  if (m < 60) return `${m} мин назад`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} ч назад`
  const d = Math.round(h / 24)
  if (d < 7) return `${d} дн назад`
  return new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}
