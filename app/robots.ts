import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

const SITE = (process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '')

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin'] }], sitemap: `${SITE}/sitemap.xml` }
}
