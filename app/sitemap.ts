import type { MetadataRoute } from 'next'
import { getHouses, getVillages } from '@/lib/data'

export const dynamic = 'force-dynamic'

const SITE = (process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '')

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/villages', '/plots', '/houses', '/mortgage', ...getVillages().map((v) => `/villages/${v.slug}`), ...getHouses().map((h) => `/houses/${h.slug}`)]
  return paths.map((p) => ({
    url: `${SITE}/ru${p}`,
    changeFrequency: p.startsWith('/villages') || p === '/plots' ? 'daily' : 'weekly',
    priority: p === '' ? 1 : p.split('/').length > 2 ? 0.7 : 0.8,
    alternates: { languages: { ru: `${SITE}/ru${p}`, en: `${SITE}/en${p}` } },
  }))
}
