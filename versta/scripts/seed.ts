// Пересоздать демо-базу: npm run seed. Удаляет DATA_DIR/versta.sqlite и заполняет заново.
import fs from 'node:fs'
import path from 'node:path'

const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data')
for (const f of ['versta.sqlite', 'versta.sqlite-wal', 'versta.sqlite-shm']) fs.rmSync(path.join(dir, f), { force: true })
process.env.DEMO_MODE = '1'

const { db } = await import('../lib/db')
const { getTotals, getVillages } = await import('../lib/data')
db()
const t = getTotals()
console.log(`База: ${path.join(dir, 'versta.sqlite')}`)
for (const v of getVillages()) console.log(`  ${v.name.ru.padEnd(18)} ${String(v.stats.total).padStart(3)} уч., свободно ${v.stats.free}`)
console.log(`Итого: ${t.total} участков, свободно ${t.free}, от ${t.priceFrom.toLocaleString('ru-RU')} ₽`)
