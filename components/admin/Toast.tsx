'use client'
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { Result } from '@/app/admin/actions'

type Toast = { id: number; text: string; bad?: boolean }
const Ctx = createContext<(r: Result | string, bad?: boolean) => void>(() => {})

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([])
  const seq = useRef(0)
  const push = useCallback((r: Result | string, bad?: boolean) => {
    const t: Toast =
      typeof r === 'string' ? { id: ++seq.current, text: r, bad } : r.ok ? { id: ++seq.current, text: r.msg ?? 'Готово' } : { id: ++seq.current, text: r.error, bad: true }
    setList((l) => [...l.slice(-2), t])
    setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 2600)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="adm-toasts" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`adm-toast${t.bad ? ' adm-toast--bad' : ''}`}>
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
