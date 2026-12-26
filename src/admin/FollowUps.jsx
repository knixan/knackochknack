import { useState } from 'react'
import { Plus, Check, CalendarPlus, CalendarClock } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { patient, user } from '../lib/logic.js'
import { TODAY, addDays, cap, fDay, relDay } from '../lib/dates.js'
import { ME, isClinical } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Dialog, Field, PatientPicker, Select, Switch } from '../ui/kit.jsx'

const AUTO = [
  ['reminders', 'Påminnelse före besök', 'Sms 48 timmar före, med länk för att omboka.'],
  ['noShowFollowup', 'Följ upp uteblivna', 'Skapar en uppgift samma dag som patienten uteblir.'],
  ['painForm', 'Smärtskattning efter två veckor', 'Skickas till Mina sidor efter varje nybesök.'],
]
export default function FollowUps() {
  const { s, act, toast } = useStore()
  const { clinicId, openBook } = useClinic()
  const [add, setAdd] = useState(false)
  const all = s.followups.filter((f) => f.clinicId === clinicId)
  const open = all.filter((f) => f.status === 'öppen').sort((a, b) => a.due.localeCompare(b.due))
  const cols = [['Försenade', open.filter((f) => f.due < TODAY)], ['I dag', open.filter((f) => f.due === TODAY)], ['Kommande', open.filter((f) => f.due > TODAY)]]
  return (
    <>
      <Head title="Uppföljning" text="Det du har lovat patienten, samlat efter datum."><button className="btn" onClick={() => setAdd(true)}><Plus size={17} />Ny uppföljning</button></Head>
      <div className="board">{cols.map(([t, list]) => <section key={t} className={t === 'Försenade' && list.length ? 'late' : ''}><h2>{t} <em>{list.length}</em></h2>
        {list.map((f) => { const p = patient(s, f.patientId); return <article key={f.id} className="card"><small>{cap(f.due < TODAY || f.due === TODAY ? relDay(f.due) : fDay(f.due))}, {user(s, f.staffId)?.name}</small><h3>{f.type}</h3><a href={`#/admin/patienter/${p.id}`}>{p.name}</a><p>{f.note}</p>
          <div className="row"><button className="btn sage sm" onClick={() => { const u = act('fuPatch', { id: f.id, patch: { status: 'klar' } }); toast('Uppföljningen är klar.', u) }}><Check size={15} />Klar</button><button className="btn ghost sm" onClick={() => openBook({ patientId: p.id })}><CalendarPlus size={15} />Boka</button><button className="icon-btn" aria-label="Skjut upp en vecka" title="Skjut upp en vecka" onClick={() => { const u = act('fuPatch', { id: f.id, patch: { due: addDays(TODAY, 7) } }); toast(`Uppskjuten till ${fDay(addDays(TODAY, 7))}.`, u) }}><CalendarClock size={17} /></button></div></article> })}
        {!list.length && <p className="empty">Inget här.</p>}</section>)}</div>
      <section className="card"><h2>Sköts automatiskt</h2><ul className="rows">{AUTO.map(([k, t, d]) => <li key={k}><div><b>{t}</b><small>{d}</small></div><Switch label={t} on={s.settings[k]} onChange={(v) => act('setting', { key: k, value: v })} /></li>)}</ul></section>
      {add && <FollowDialog onClose={() => setAdd(false)} />}
    </>
  )
}
export function FollowDialog({ patientId, onClose }) {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const [pid, setPid] = useState(patientId || null)
  const cid = pid ? patient(s, pid).clinicId : clinicId
  const staff = s.users.filter((u) => u.clinicId === cid && isClinical(u))
  const [f, setF] = useState({ type: 'Ring upp', due: addDays(TODAY, 7), staffId: ME, note: '' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!pid) return setErr('Välj en patient.')
    const u = act('fuAdd', { item: { id: uid('F'), patientId: pid, clinicId: cid, ...f, staffId: staff.some((x) => x.id === f.staffId) ? f.staffId : staff[0].id, status: 'öppen' } })
    onClose(); toast('Uppföljningen är planerad.', u)
  }
  return (
    <Dialog side title="Ny uppföljning" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>Spara</button></>}>
      <PatientPicker value={pid} onChange={setPid} clinicId={clinicId} error={err} />
      <Field label="Vad ska göras?"><Select value={f.type} onChange={set('type')} options={['Ring upp', 'Smärtskattning', 'Skicka övningar', 'Nytt besök', 'Plan för återgång']} /></Field>
      <div className="two"><Field label="När?"><input type="date" min={TODAY} value={f.due} onChange={(e) => e.target.value && set('due')(e)} /></Field><Field label="Vem?"><Select value={f.staffId} onChange={set('staffId')} options={staff.map((u) => [u.id, u.name])} /></Field></div>
      <Field label="Notering"><textarea rows={3} value={f.note} onChange={set('note')} /></Field>
    </Dialog>
  )
}
