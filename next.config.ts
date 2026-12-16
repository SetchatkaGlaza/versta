import type { NextConfig } from 'next'

// Корень проекта задаём явно: иначе Next.js может принять за корень папку выше,
// если там случайно лежит свой package-lock.json (например, C:\Users\<имя>).
const root = process.cwd()

const nextConfig: NextConfig = {
  // Docker и Amvera собирают автономный сервер (NEXT_OUTPUT=standalone в Dockerfile).
  // Локально обычная сборка, чтобы работал `npm start`.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false, globalNotFound: true },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [70, 75],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600, 1920],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      {
        source: '/(img|tour|fonts)/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
}

export default nextConfig
