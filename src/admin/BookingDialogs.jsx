import { useMemo, useState } from 'react'
import { FileText, MessageSquare } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { fits, patient, staffFor, user, STATUS, live, matches } from '../lib/logic.js'
import { NOW, TODAY, age, cap, fDay, fLong, hm, isClosed, nextOpen, toMin } from '../lib/dates.js'
import { TREATMENTS, isClinical, kr, treatment, AREAS } from '../data/clinic.js'
import { Dialog, Field, PatientPicker, Seg, Select, Status, Tags } from '../ui/kit.jsx'
import { Avatar } from '../ui/Photo.jsx'

const grid = (st, staffId, date, len, skip) => {
  const out = []
  for (let m = 480; m + len <= 1020; m += 15) if (fits(st, staffId, date, m, len, skip)) out.push(m)
  return out
}

export function NewBooking({ init, onClose }) {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const clin = init.staffId ? user(s, init.staffId).clinicId : clinicId
  const [mode, setMode] = useState('besok')
  const [pid, setPid] = useState(init.patientId || null)
  const [isNew, setIsNew] = useState(false)
  const [np, setNp] = useState({ name: '', birth: '', phone: '' })
  const role = init.staffId && user(s, init.staffId).role
  const [tid, setTid] = useState(init.treatmentId || (role ? TREATMENTS.find((t) => t.role === role && t.id !== 'nybesok')?.id : 'aterbesok'))
  const staff = mode === 'block' ? s.users.filter((u) => u.clinicId === clin && isClinical(u) && u.active) : staffFor(s, clin, tid)
  const [sid, setSid] = useState(init.staffId || '')
  const staffId = staff.some((u) => u.id === sid) ? sid : staff[0]?.id
  const [date, setDate] = useState(init.date || TODAY)
  const [blockLen, setBlockLen] = useState('60')
  const len = mode === 'block' ? +blockLen : treatment(tid).min
  const free = useMemo(() => (staffId ? grid(s, staffId, date, len) : []).filter((m) => date > TODAY || m >= NOW), [s, staffId, date, len])
  const [start, setStart] = useState(init.start ?? null)
  const time = free.includes(start) ? start : free[0]
  const [note, setNote] = useState('')
  const [err, setErr] = useState({})

  const save = () => {
    const e = {}
    if (mode === 'besok' && !isNew && !pid) e.p = 'Välj en patient eller skapa en ny.'
    if (mode === 'besok' && isNew) {
      if (np.name.trim().split(/\s+/).length < 2) e.name = 'Skriv för- och efternamn.'
      if (!np.birth || np.birth > TODAY) e.birth = 'Ange födelsedatum.'
      if (np.phone.replace(/\D/g, '').length < 8) e.phone = 'Ange ett telefonnummer.'
    }
    if (time === undefined) e.time = 'Ingen ledig tid den dagen. Välj ett annat datum.'
    setErr(e)
    if (Object.keys(e).length) return
    let p = null
    let patientId = mode === 'block' ? null : pid
    if (mode === 'besok' && isNew) {
      const [f, ...l] = np.name.trim().split(/\s+/)
      patientId = `P${1001 + s.patients.length}`
      p = { id: patientId, first: f, last: l.join(' '), name: `${f} ${l.join(' ')}`, birth: np.birth, phone: np.phone, email: '', clinicId: clin, staffId, area: 'landrygg', tags: [], portal: false, created: TODAY }
    }
    const appt = { id: uid('B'), patientId, clinicId: clin, staffId, treatmentId: mode === 'block' ? null : tid, date, start: time, len, status: mode === 'block' ? 'block' : 'bokad', source: 'reception', note }
    const id = act('book', { appt, patient: p })
    onClose()
    toast(mode === 'block' ? 'Frånvaron är inlagd.' : `Bokat ${fDay(date)} kl. ${hm(time)}.`, id)
  }
  return (
    <Dialog side title={mode === 'block' ? 'Lägg in frånvaro' : 'Ny bokning'} onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>{mode === 'block' ? 'Lägg in frånvaro' : 'Boka'}</button></>}>
      <Seg label="Typ" value={mode} onChange={setMode} options={[['besok', 'Besök'], ['block', 'Frånvaro för personal']]} />
      {mode === 'besok' && (isNew ? <div className="newp"><div className="split"><b>Ny patient</b><button className="linkish" onClick={() => setIsNew(false)}>Sök befintlig</button></div>
        <Field label="För- och efternamn" error={err.name}><input value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} /></Field>
        <div className="two"><Field label="Födelsedatum" error={err.birth}><input type="date" max={TODAY} value={np.birth} onChange={(e) => setNp({ ...np, birth: e.target.value })} /></Field><Field label="Mobilnummer" error={err.phone}><input type="tel" value={np.phone} onChange={(e) => setNp({ ...np, phone: e.target.value })} /></Field></div></div>
        : <div><PatientPicker value={pid} onChange={setPid} clinicId={clin} error={err.p} />{!pid && <button className="linkish" onClick={() => setIsNew(true)}>Skapa ny patient</button>}</div>)}
      {mode === 'besok' && <Field label="Besök"><Select value={tid} onChange={(e) => setTid(e.target.value)} options={TREATMENTS.map((t) => [t.id, `${t.name}, ${t.min} min`])} /></Field>}
      <Field label="Behandlare"><Select value={staffId} onChange={(e) => setSid(e.target.value)} options={staff.map((u) => [u.id, u.name])} /></Field>
      <div className="two"><Field label="Datum" hint={isClosed(date) ? 'Stängt den här dagen.' : ''}><input type="date" min={TODAY} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></Field>
        <Field label="Ledig starttid" error={err.time}><Select value={time ?? ''} onChange={(e) => setStart(+e.target.value)} options={free.length ? free.map((m) => [m, hm(m)]) : [['', 'Ingen ledig tid']]} /></Field></div>
      {mode === 'block' && <Field label="Längd"><Select value={blockLen} onChange={(e) => setBlockLen(e.target.value)} options={[['30', '30 minuter'], ['60', '1 timme'], ['120', '2 timmar'], ['240', '4 timmar']]} /></Field>}
      <Field label={mode === 'block' ? 'Orsak' : 'Notering'} hint={mode === 'block' ? 'Till exempel utbildning eller sjuk.' : 'Syns för personal, inte för patienten.'}><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </Dialog>
  )
}

const SRC = { webb: 'webbplatsen', reception: 'receptionen', länk: 'en bokningslänk', 'mina sidor': 'Mina sidor', väntelista: 'väntelistan' }
export function Visit({ id, onClose }) {
  const { s, act, toast, get } = useStore()
  const a = s.appts.find((x) => x.id === id)
  const [move, setMove] = useState(false)
  const [m, setM] = useState({ date: a?.date >= TODAY ? a.date : TODAY, staffId: a?.staffId, start: a?.start })
  if (!a) return null
  if (a.status === 'block') return <Dialog side title="Frånvaro" onClose={onClose} foot={<button className="btn danger" onClick={() => { const u = act('status', { id, status: 'avbokad' }); onClose(); toast('Frånvaron är borttagen.', u) }}>Ta bort</button>}><p>{user(s, a.staffId).name}, {fDay(a.date)} kl. {hm(a.start)}–{hm(a.start + a.len)}</p><p>{a.note}</p></Dialog>
  const p = patient(s, a.patientId)
  const t = treatment(a.treatmentId)
  const st = (status, text) => {
    const u = act('status', { id, status })
    if (status === 'avbokad') {
      const w = get().waitlist.find((x) => x.offer && x.offer.staffId === a.staffId && x.offer.date === a.date && x.offer.start === a.start)
      text = w ? `Avbokat. Tiden är erbjuden till ${patient(get(), w.patientId).name} från väntelistan.` : 'Besöket är avbokat. Ingen på väntelistan passade tiden.'
      onClose()
    }
    toast(text, u)
  }
  const free = grid(s, m.staffId, m.date, a.len, a.id).filter((x) => m.date > TODAY || x >= NOW)
  const mt = free.includes(m.start) ? m.start : free[0]
  const future = ['bokad', 'ankommen'].includes(a.status)
  return (
    <Dialog side title={t.name} onClose={onClose} foot={<><a className="btn" href={`#/admin/patienter/${p.id}`} onClick={onClose}><FileText size={17} />Öppna journal</a>{future && !move && <button className="btn ghost" onClick={() => setMove(true)}>Flytta</button>}</>}>
      <div className="v-p"><Avatar name={p.name} size={48} /><div><b>{p.name}</b><small>{age(p.birth)} år, {p.phone}</small></div></div>
      <Tags p={p} />
      <dl className="facts"><dt>Tid</dt><dd>{cap(fLong(a.date))}, {hm(a.start)}–{hm(a.start + a.len)}</dd><dt>Behandlare</dt><dd>{user(s, a.staffId).name}</dd><dt>Pris</dt><dd>{kr(t.price)}</dd><dt>Bokad via</dt><dd>{SRC[a.source]}</dd><dt>Status</dt><dd><Status s={a.status} /></dd>{a.note && <><dt>Notering</dt><dd>{a.note}</dd></>}</dl>
      {move ? <div className="movebox"><h3>Flytta besöket</h3><Field label="Behandlare"><Select value={m.staffId} onChange={(e) => setM({ ...m, staffId: e.target.value })} options={staffFor(s, a.clinicId, a.treatmentId).map((u) => [u.id, u.name])} /></Field>
        <div className="two"><Field label="Datum"><input type="date" min={TODAY} value={m.date} onChange={(e) => e.target.value && setM({ ...m, date: e.target.value })} /></Field><Field label="Tid"><Select value={mt ?? ''} onChange={(e) => setM({ ...m, start: +e.target.value })} options={free.length ? free.map((x) => [x, hm(x)]) : [['', 'Ingen ledig tid']]} /></Field></div>
        <div className="row"><button className="btn" disabled={mt === undefined} onClick={() => { const u = act('move', { id, date: m.date, staffId: m.staffId, start: mt }); onClose(); toast(`Flyttat till ${fDay(m.date)} kl. ${hm(mt)}.`, u) }}>Flytta hit</button><button className="btn ghost" onClick={() => setMove(false)}>Ångra</button></div></div>
        : <div className="v-act"><h3>Ändra status</h3><div className="row">
          {a.status === 'bokad' && a.date === TODAY && <button className="btn sage sm" onClick={() => st('ankommen', `${p.name} är i väntrummet.`)}>Checka in</button>}
          {a.status === 'ankommen' && <button className="btn sage sm" onClick={() => st('pagar', 'Besöket har börjat.')}>Starta</button>}
          {['pagar', 'ankommen'].includes(a.status) && <button className="btn sage sm" onClick={() => st('klar', 'Besöket är klart.')}>Klar</button>}
          {future && a.date === TODAY && <button className="btn ghost sm" onClick={() => st('utebliven', s.settings.noShowFollowup ? 'Markerad som utebliven. En uppföljning är skapad.' : 'Markerad som utebliven.')}>Uteblev</button>}
          {future && <button className="btn danger-q sm" onClick={() => st('avbokad')}>Avboka</button>}
          {future && <button className="btn ghost sm" onClick={() => toast('Demo: en påminnelse skulle skickas som sms.')}><MessageSquare size={15} />Skicka påminnelse</button>}
          {['klar', 'utebliven', 'avbokad'].includes(a.status) && <p className="fine">Besöket är avslutat och kan inte ändras.</p>}</div></div>}
    </Dialog>
  )
}
