import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, verifySession } from '@/lib/auth'
import { db } from '@/lib/db'
import { AdminNav } from '@/components/admin/AdminNav'
import { ToastProvider } from '@/components/admin/Toast'
import { logout } from '../actions'
import { Logo } from '@/components/Icon'

export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts пропускает только при наличии cookie, а подпись проверяем здесь
  if (!verifySession((await cookies()).get(COOKIE)?.value)) redirect('/admin/login')
  const fresh = (db().prepare("SELECT COUNT(*) n FROM leads WHERE status = 'new'").get() as { n: number }).n
  return (
    <ToastProvider>
      <div className="adm">
        <aside className="adm-side">
          <a href="/admin" className="adm-side__brand">
            <Logo size={26} />
            <span>
              Верста <small>CRM</small>
            </span>
          </a>
          <AdminNav fresh={fresh} />
          <div className="adm-side__foot">
            <a href="/ru" target="_blank" rel="noreferrer">
              Открыть сайт ↗
            </a>
            <form action={logout}>
              <button type="submit">Выйти</button>
            </form>
          </div>
        </aside>
        <main className="adm-main">{children}</main>
      </div>
    </ToastProvider>
  )
}
