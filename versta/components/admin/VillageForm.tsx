'use client'
import { useState, useTransition } from 'react'
import { saveVillage } from '@/app/admin/actions'
import type { L10n } from '@/lib/villages'
import { useToast } from './Toast'

type Mort = 'family' | 'rural' | 'it' | 'market'
interface V {
  id: number
  name: L10n
  tagline: L10n
  about: L10n
  stage: 'selling' | 'building' | 'done'
  year: number
  km: number
  minutes: number
  gas: boolean | 'soon'
  mortgage: Mort[]
  published: boolean
}

export function VillageForm({ village, programs }: { village: V; programs: { code: string; name: string }[] }) {
  const [v, setV] = useState(village)
  const [dirty, setDirty] = useState(false)
  const [pending, start] = useTransition()
  const toast = useToast()
  const set = (patch: Partial<V>) => (setV((x) => ({ ...x, ...patch })), setDirty(true))
  const setL = (k: 'name' | 'tagline' | 'about', lang: 'ru' | 'en', val: string) => set({ [k]: { ...v[k], [lang]: val } } as Partial<V>)

  return (
    <form
      className="adm-card"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const { id, ...patch } = v
          const r = await saveVillage(id, patch)
          toast(r)
          if (r.ok) setDirty(false)
        })
      }}
    >
      <div className="adm-card__head">
        <h2>Описание посёлка</h2>
        <label className="check">
          <input type="checkbox" checked={v.published} onChange={(e) => set({ published: e.target.checked })} /> Опубликован на сайте
        </label>
      </div>
      <div className="adm-i18n">
        {(['ru', 'en'] as const).map((lang) => (
          <fieldset key={lang}>
            <legend>{lang === 'ru' ? 'Русский' : 'English'}</legend>
            <label className="field">
              <span>Название</span>
              <input className="input" value={v.name[lang]} onChange={(e) => setL('name', lang, e.target.value)} required />
            </label>
            <label className="field">
              <span>Слоган</span>
              <input className="input" value={v.tagline[lang]} onChange={(e) => setL('tagline', lang, e.target.value)} required />
            </label>
            <label className="field">
              <span>О посёлке</span>
              <textarea className="input" rows={4} value={v.about[lang]} onChange={(e) => setL('about', lang, e.target.value)} required />
            </label>
          </fieldset>
        ))}
      </div>
      <div className="adm-fields">
        <label className="field">
          <span>Этап</span>
          <select className="select" value={v.stage} onChange={(e) => set({ stage: e.target.value as V['stage'] })}>
            <option value="selling">Продажи</option>
            <option value="building">Строится</option>
            <option value="done">Заселён</option>
          </select>
        </label>
        <label className="field">
          <span>Год сдачи</span>
          <input className="input" type="number" min={2000} max={2099} value={v.year} onChange={(e) => set({ year: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Км от города</span>
          <input className="input" type="number" min={1} max={300} value={v.km} onChange={(e) => set({ km: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Минут на машине</span>
          <input className="input" type="number" min={1} max={600} value={v.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Газ</span>
          <select className="select" value={String(v.gas)} onChange={(e) => set({ gas: e.target.value === 'soon' ? 'soon' : e.target.value === 'true' })}>
            <option value="true">Подведён</option>
            <option value="soon">Скоро</option>
            <option value="false">Нет</option>
          </select>
        </label>
      </div>
      <fieldset className="adm-checks">
        <legend>Ипотечные программы посёлка</legend>
        {programs.map((p) => (
          <label key={p.code} className="check">
            <input
              type="checkbox"
              checked={v.mortgage.includes(p.code as Mort)}
              onChange={(e) => set({ mortgage: e.target.checked ? [...v.mortgage, p.code as Mort] : v.mortgage.filter((m) => m !== p.code) })}
            />
            {p.name}
          </label>
        ))}
      </fieldset>
      <div className="adm-savebar" data-dirty={dirty || undefined}>
        <span>{dirty ? 'Есть несохранённые изменения' : 'Все изменения сохранены'}</span>
        <button className="btn btn--sm" disabled={!dirty || pending}>
          {pending ? 'Сохраняем…' : 'Сохранить'}
        </button>
      </div>
    </form>
  )
}
