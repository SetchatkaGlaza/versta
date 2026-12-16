// Телефоны: без зависимостей, используется и на сервере, и в браузере.
/** Телефон → +7XXXXXXXXXX. Принимает 8…, 7…, +7…, 10 цифр без кода; иностранные номера 10–15 цифр — как есть. */
export function normalizePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, '')
  if (d.length === 10 && d[0] === '9') return `+7${d}`
  if (d.length === 11 && (d[0] === '8' || d[0] === '7')) return `+7${d.slice(1)}`
  if (raw.trim().startsWith('+') && d.length >= 10 && d.length <= 15 && d[0] !== '7') return `+${d}`
  return null
}

export function formatPhone(p: string): string {
  const m = p.match(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/)
  return m ? `+7 ${m[1]} ${m[2]}-${m[3]}-${m[4]}` : p
}
