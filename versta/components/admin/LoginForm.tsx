'use client'
import { useActionState } from 'react'
import { login } from '@/app/admin/actions'

export function LoginForm({ next, demo }: { next: string; demo: boolean }) {
  const [state, action, pending] = useActionState(login, {})
  return (
    <form action={action} className="adm-form">
      {demo && (
        <p className="adm-note">
          Демо-доступ: логин <b>admin</b>, пароль <b>demo12345</b>
        </p>
      )}
      <input type="hidden" name="next" value={next} />
      <label className="field">
        <span>Логин</span>
        <input className="input" name="user" autoComplete="username" required defaultValue={demo ? 'admin' : ''} />
      </label>
      <label className="field">
        <span>Пароль</span>
        <input className="input" name="password" type="password" autoComplete="current-password" required autoFocus />
      </label>
      {state.error && (
        <p className="adm-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn--block" disabled={pending}>
        {pending ? 'Входим…' : 'Войти'}
      </button>
    </form>
  )
}
