import { useState } from 'react'
import { Trash2, Zap } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { allTags } from '../lib/logic.js'
import { Head } from '../ui/Shell.jsx'
import { Field, Tag } from '../ui/kit.jsx'

const TONES = [['sage', 'Grön'], ['pine', 'Mörkgrön'], ['blue', 'Blå'], ['amber', 'Gul'], ['red', 'Röd'], ['grey', 'Grå']]
export default function TagsPage() {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const [name, setName] = useState('')
  const [tone, setTone] = useState('sage')
  const [err, setErr] = useState('')
  const n = {}
  for (const p of s.patients) if (p.clinicId === clinicId) for (const t of allTags(s, p)) n[t.id] = (n[t.id] || 0) + 1
  const save = (e) => {
    e.preventDefault()
    if (!name.trim()) return setErr('Skriv ett namn.')
    if (s.tags.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())) return setErr('Det finns redan en tagg med det namnet.')
    const u = act('tagAdd', { item: { id: uid('t'), name: name.trim(), tone } })
    setName(''); toast('Taggen är skapad.', u)
  }
  const row = (t) => <li key={t.id}><div><Tag tag={t} />{t.rule && <small>{t.rule}</small>}</div><a href={`#/admin/patienter?tagg=${t.id}`}>{n[t.id] || 0} patienter</a>{!t.rule && <button className="icon-btn" aria-label={`Ta bort taggen ${t.name}`} onClick={() => { const u = act('tagRemove', { id: t.id }); toast(`Taggen ${t.name} är borttagen.`, u) }}><Trash2 size={17} /></button>}</li>
  return (
    <>
      <Head title="Taggar" text="Gör det lätt att hitta och följa upp rätt patienter." />
      <div className="tagpage"><section className="card"><h2><Zap size={18} />Sätts automatiskt</h2><ul className="rows">{s.tags.filter((t) => t.rule).map(row)}</ul></section>
        <section className="card"><h2>Egna taggar</h2><ul className="rows">{s.tags.filter((t) => !t.rule).map(row)}</ul></section>
        <form className="card" onSubmit={save}><h2>Ny tagg</h2><Field label="Namn" error={err}><input value={name} maxLength={24} onChange={(e) => { setName(e.target.value); setErr('') }} /></Field>
          <fieldset><legend>Färg</legend><div className="tones">{TONES.map(([k, t]) => <label key={k}><input type="radio" name="ton" checked={tone === k} onChange={() => setTone(k)} /><span className={`tag t-${k}`}>{t}</span></label>)}</div></fieldset><button className="btn">Skapa tagg</button></form></div>
    </>
  )
}
