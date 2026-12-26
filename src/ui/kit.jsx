import { useEffect, useId, useRef, useState } from 'react'
import { X, Search, Check } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { patient, allTags, STATUS } from '../lib/logic.js'
import { age } from '../lib/dates.js'
import { Avatar } from './Photo.jsx'

export function Dialog({ title, onClose, side, wide, children, foot }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
    document.documentElement.classList.add('locked')
    return () => document.documentElement.classList.remove('locked')
  }, [])
  return (
    <dialog ref={ref} className={`dlg ${side ? 'side' : ''} ${wide ? 'wide' : ''}`} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => e.target === ref.current && onClose()}>
      <div className="dlg-in">
        <header><h2 id={id}>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Stäng"><X size={20} /></button></header>
        <div className="dlg-body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </dialog>
  )
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`field ${className} ${error ? 'bad' : ''}`}>
      <span className="lab">{label}</span>{children}
      {error ? <span className="err">{error}</span> : hint && <span className="hint">{hint}</span>}
    </label>
  )
}
export const Select = ({ options, ...p }) => (
  <select {...p}>{options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>
)
export const Switch = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => onChange(!on)}><i /></button>
)
export function Seg({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, t]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}
    </div>
  )
}
export const Tag = ({ tag, onRemove }) => (
  <span className={`tag t-${tag.tone}`}>{tag.name}{onRemove && <button onClick={onRemove} aria-label={`Ta bort taggen ${tag.name}`}><X size={12} /></button>}</span>
)
export function Tags({ p, max = 9 }) {
  const { s } = useStore()
  const t = allTags(s, p)
  return <span className="tags">{t.slice(0, max).map((x) => <Tag key={x.id} tag={x} />)}{t.length > max && <span className="tag t-grey">+{t.length - max}</span>}</span>
}
export const Status = ({ s }) => <span className={`status s-${s}`}><i />{STATUS[s]}</span>

export function Table({ cols, rows, rowKey = (r) => r.id, onRow, empty = 'Inget att visa.', label }) {
  if (!rows.length) return <p className="empty">{empty}</p>
  return (
    <table className="tbl" aria-label={label}>
      <thead><tr>{cols.map((c) => <th key={c.h} className={c.num ? 'num' : ''}>{c.h}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={rowKey(r)} className={onRow ? 'link' : ''} onClick={onRow && ((e) => !e.target.closest('button,a,select,input') && onRow(r))}>
            {cols.map((c) => <td key={c.h} data-l={c.h} className={`${c.num ? 'num' : ''} ${c.main ? 'main' : ''}`}>{c.r(r)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export const searchPatients = (st, q, clinicId, limit = 7) => {
  const n = q.trim().toLowerCase()
  if (!n) return []
  const out = []
  for (const p of st.patients) {
    if (clinicId && p.clinicId !== clinicId) continue
    if (p.name.toLowerCase().includes(n) || p.id.toLowerCase().includes(n) || p.phone.replace(/\D/g, '').includes(n.replace(/\D/g, '') || '§')) out.push(p)
    if (out.length === limit) break
  }
  return out
}
export function PatientPicker({ value, onChange, clinicId, error }) {
  const { s } = useStore()
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const p = value && patient(s, value)
  const id = useId()
  if (p) return (
    <div className="picked"><Avatar name={p.name} /><span><b>{p.name}</b><small>{p.id}, {age(p.birth)} år</small></span>
      <button type="button" className="btn quiet sm" onClick={() => onChange(null)}>Byt</button></div>
  )
  const hits = searchPatients(s, q, clinicId)
  const choose = (x) => { onChange(x.id); setQ(''); setHi(0) }
  return (
    <div className={`picker ${error ? 'bad' : ''}`}>
      <span className="lab" id={id}>Patient</span>
      <div className="search"><Search size={17} />
        <input role="combobox" aria-labelledby={id} aria-expanded={hits.length > 0} aria-controls={`${id}-l`} autoComplete="off" value={q} placeholder="Namn, nummer eller telefon"
          onChange={(e) => { setQ(e.target.value); setHi(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, hits.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
            if (e.key === 'Enter' && hits[hi]) { e.preventDefault(); choose(hits[hi]) }
          }} />
      </div>
      {q && <ul role="listbox" id={`${id}-l`}>{hits.length ? hits.map((x, i) => (
        <li key={x.id} role="option" aria-selected={i === hi} onMouseDown={(e) => { e.preventDefault(); choose(x) }}><b>{x.name}</b><small>{x.id}, {age(x.birth)} år</small></li>
      )) : <li className="none">Ingen patient matchar. Kontrollera stavningen.</li>}</ul>}
      {error && <span className="err">{error}</span>}
    </div>
  )
}

// Stapeldiagram i en färg, med värde vid hovring och fokus samt tabellvy.
export function Bars({ data, unit, label, height = 190, hl }) {
  const [tab, setTab] = useState(false)
  const max = Math.max(...data.map((d) => d.v), 1)
  const mag = 10 ** Math.floor(Math.log10(max))
  const top = [1, 1.5, 2, 3, 4, 5, 7.5, 10].map((k) => k * mag).find((x) => x >= max)
  return (
    <div className="chart">
      <button className="linkish chart-tab" onClick={() => setTab(!tab)}>{tab ? 'Visa som diagram' : 'Visa som tabell'}</button>
      {tab ? (
        <table className="mini"><thead><tr><th>Period</th><th className="num">{unit}</th></tr></thead><tbody>{data.map((d) => <tr key={d.k}><td>{d.t || d.k}</td><td className="num">{d.v.toLocaleString('sv-SE')}</td></tr>)}</tbody></table>
      ) : (
        <div className="bars" role="group" aria-label={label} style={{ height }}>
          {[1, 0.5].map((g) => <div key={g} className="grid" style={{ bottom: `calc(24px + (100% - 24px) * ${g * 0.92})` }}><span>{Math.round(top * g).toLocaleString('sv-SE')}</span></div>)}
          {data.map((d, i) => (
            <div key={d.k} className={`bar ${hl === i ? 'hl' : ''}`} tabIndex={0} aria-label={`${d.t || d.k}: ${d.v} ${unit}`}>
              <span className="tip"><b>{d.v.toLocaleString('sv-SE')}</b> {unit}<small>{d.t || d.k}</small></span>
              <i style={{ height: `calc((100% - 24px) * ${(d.v / top) * 0.92})` }} /><em>{d.k}</em>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export const Meter = ({ v, label }) => <span className="meter" role="img" aria-label={`${label || ''} ${Math.round(v * 100)} procent`}><i style={{ width: `${v * 100}%` }} /></span>
export const Done = ({ children }) => <p className="done"><Check size={18} />{children}</p>

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true } catch {
    const t = document.createElement('textarea')
    t.value = text
    document.body.append(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}
