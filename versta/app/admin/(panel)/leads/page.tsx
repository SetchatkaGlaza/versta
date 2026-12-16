import type { Metadata } from 'next'
import { getLeads } from '@/lib/admin'
import { LeadsBoard } from '@/components/admin/LeadsBoard'

export const metadata: Metadata = { title: 'Заявки' }
export const dynamic = 'force-dynamic'

export default function LeadsPage() {
  const leads = getLeads()
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Заявки</h1>
          <p>Перетаскивайте карточки между колонками. Заявка с участком бронирует его в один клик.</p>
        </div>
      </header>
      <LeadsBoard initial={leads} />
    </>
  )
}
