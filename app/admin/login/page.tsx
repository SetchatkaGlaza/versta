import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, adminPassword, verifySession } from '@/lib/auth'
import { LoginForm } from '@/components/admin/LoginForm'
import { Logo } from '@/components/Icon'

export const metadata: Metadata = { title: 'Вход' }
export const dynamic = 'force-dynamic'

export default async function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  if (verifySession((await cookies()).get(COOKIE)?.value)) redirect('/admin')
  const sp = await searchParams
  const demo = !process.env.ADMIN_PASSWORD && process.env.DEMO_MODE !== '0'
  const closed = adminPassword() === null
  return (
    <main className="adm-login">
      <div className="adm-login__card">
        <a href="/ru" className="adm-login__brand">
          <Logo size={30} /> Верста
        </a>
        <h1>Вход для менеджеров</h1>
        {closed ? (
          <p className="adm-note adm-note--warn">Вход закрыт: задайте переменную окружения ADMIN_PASSWORD и перезапустите приложение.</p>
        ) : (
          <LoginForm next={typeof sp.next === 'string' ? sp.next : ''} demo={demo} />
        )}
      </div>
    </main>
  )
}
