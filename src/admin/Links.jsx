import { useState } from 'react'
import { Copy, ExternalLink, Plus } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { user, firstSlots } from '../lib/logic.js'
import { TODAY, addDays, cap, fDate, fDay, hm } from '../lib/dates.js'
import { DAYS, PARTS, TREATMENTS, treatment } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Dialog, Field, Meter, Select, Switch, Tag, copy } from '../ui/kit.jsx'
import { DayChips } from './Waitlist.jsx'

const url = (l) => `${location.href.split('#')[0]}#/l/${l.slug}`
export default function Links() {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const [add, setAdd] = useState(false)
  const list = s.links.filter((l) => l.clinicId === clinicId)
  const state = (l) => (l.expires < TODAY ? 'Har gått ut' : l.max && l.uses >= l.max ? 'Fullbokad' : l.active ? 'Aktiv' : 'Pausad')
  const cp = async (l) => toast((await copy(url(l))) ? 'Länken är kopierad.' : `Kopiera länken själv: ${url(l)}`)
  return (
    <>
      <Head title="Bokningslänkar" text="En länk visar bara de tider du har valt. Skicka den i sms, mejl eller lägg den på en webbplats."><button className="btn" onClick={() => setAdd(true)}><Plus size={17} />Ny länk</button></Head>
      <div className="links">{list.map((l) => { const st = state(l); return (
        <article key={l.id} className={`card ${st === 'Aktiv' ? '' : 'off'}`}><header><h2>{l.name}</h2><span className={`pill ${st === 'Aktiv' ? 'k-signerad' : ''}`}>{st}</span></header>
          <p>{treatment(l.treatmentId).name}, {l.staffId ? user(s, l.staffId).name : 'alla behandlare'}. {l.days.length === 5 ? 'Alla vardagar' : cap(l.days.map((d) => DAYS[d - 1]).join(', '))}, {PARTS[l.part].toLowerCase()}.</p>
          {l.tagIds.length > 0 && <p className="tags"><small>Taggar patienten:</small>{l.tagIds.map((t) => { const x = s.tags.find((y) => y.id === t); return x && <Tag key={t} tag={x} /> })}</p>}
          <div className="l-stat"><span><b>{l.uses}</b> bokade av {l.opens} öppnade</span><Meter v={l.opens ? Math.min(1, l.uses / l.opens) : 0} label="Andel som bokat" /><small>Gäller till {fDate(l.expires)}{l.max ? `, högst ${l.max} bokningar` : ''}</small></div>
          <code>/l/{l.slug}</code>
          <footer><button className="btn ghost sm" onClick={() => cp(l)}><Copy size={15} />Kopiera</button><a className="btn ghost sm" href={`#/l/${l.slug}`}><ExternalLink size={15} />Prova</a>{l.expires >= TODAY && <Switch on={l.active} label={`Länken ${l.name} är aktiv`} onChange={(v) => act('linkPatch', { id: l.id, patch: { active: v } })} />}</footer></article>) })}
        {!list.length && <p className="empty">Mottagningen har inga länkar än. Skapa en för ditt vanligaste återbesök.</p>}</div>
      {add && <Add onClose={() => setAdd(false)} onDone={cp} />}
    </>
  )
}
function Add({ onClose, onDone }) {
  const { s, act } = useStore()
  const { clinicId } = useClinic()
  const [f, setF] = useState({ name: '', treatmentId: 'aterbesok', staffId: '', days: [1, 2, 3, 4, 5], part: 'any', expires: addDays(TODAY, 30), max: '', tag: '' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const staff = s.users.filter((u) => u.clinicId === clinicId && u.role === treatment(f.treatmentId).role && u.active)
  const pre = firstSlots(s, { clinicId, treatmentId: f.treatmentId, staffId: f.staffId || null, days: f.days, part: f.part }, 4)
  const save = () => {
    if (!f.name.trim()) return setErr('Ge länken ett namn. Patienten ser det som rubrik.')
    const id = uid('L')
    const slug = `${f.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${id.slice(-3)}`
    const item = { id, slug, name: f.name.trim(), clinicId, treatmentId: f.treatmentId, staffId: f.staffId || null, days: f.days, part: f.part, expires: f.expires, max: +f.max || null, opens: 0, uses: 0, tagIds: f.tag ? [f.tag] : [], active: true }
    act('linkAdd', { item }); onClose(); onDone(item)
  }
  return (
    <Dialog side title="Ny bokningslänk" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>Skapa och kopiera</button></>}>
      <Field label="Namn" error={err} hint="Visas som rubrik för patienten."><input value={f.name} onChange={(e) => { set('name')(e); setErr('') }} placeholder="Till exempel Kontroll efter sex veckor" /></Field>
      <Field label="Besök"><Select value={f.treatmentId} onChange={(e) => setF({ ...f, treatmentId: e.target.value, staffId: '' })} options={TREATMENTS.map((t) => [t.id, t.name])} /></Field>
      <Field label="Behandlare"><Select value={f.staffId} onChange={set('staffId')} options={[['', 'Alla som kan'], ...staff.map((u) => [u.id, u.name])]} /></Field>
      <DayChips value={f.days} onChange={(days) => setF({ ...f, days })} />
      <div className="two"><Field label="Tid på dagen"><Select value={f.part} onChange={set('part')} options={Object.entries(PARTS)} /></Field><Field label="Gäller till"><input type="date" min={TODAY} value={f.expires} onChange={(e) => e.target.value && set('expires')(e)} /></Field>
        <Field label="Högst antal bokningar"><input type="number" min="1" placeholder="Obegränsat" value={f.max} onChange={set('max')} /></Field><Field label="Tagga patienten"><Select value={f.tag} onChange={set('tag')} options={[['', 'Ingen tagg'], ...s.tags.filter((t) => !t.rule).map((t) => [t.id, t.name])]} /></Field></div>
      <div className="preview"><h3>Första tiderna patienten ser</h3>{pre.length ? <p>{pre.map((x) => `${fDay(x.date)} ${hm(x.start)}`).join(', ')}</p> : <p>Inga tider passar de valen just nu.</p>}</div>
    </Dialog>
  )
}
