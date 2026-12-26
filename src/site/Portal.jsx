import { useState } from 'react'
import { CalendarClock, FileText, Printer, Dumbbell, LineChart } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { ofPatient, patient, user, sickNow, sickEnd, firstSlots, notesOf, SICK_STATUS } from '../lib/logic.js'
import { NOW, TODAY, addDays, cap, fDate, fDay, fLong, fShort, hm, relDay } from '../lib/dates.js'
import { area, clinic, treatment } from '../data/clinic.js'
import { Dialog, Field, Status, Select, Done } from '../ui/kit.jsx'
import { Certificate } from '../ui/Certificate.jsx'
import { PainChart } from '../ui/PainChart.jsx'
import { bookUrl } from './Home.jsx'

const EX = [['Höftfällning med pinne', '3 × 10, varje dag'], ['Bäckenlyft', '3 × 12, varannan dag'], ['Fågelhunden', '2 × 8 per sida, varje dag']]

export default function Portal() {
  const { s, act, toast } = useStore()
  const p = patient(s, s.portalId)
  const all = ofPatient(s, p.id)
  const next = all.filter((a) => ['bokad', 'ankommen'].includes(a.status) && (a.date > TODAY || (a.date === TODAY && a.start > NOW)))
  const past = all.filter((a) => a.status === 'klar').reverse()
  const certs = s.sick.filter((x) => x.patientId === p.id)
  const [dlg, setDlg] = useState(null)
  const [ex, setEx] = useState([0])
  const [pain, setPain] = useState(3)
  const sent = s.symptoms[p.id]
  const n = next[0]
  const fl = s.flags[p.clinicId]
  return (
    <>
      <section className="page-head"><div className="wrap portal-head"><div><h1>Hej {p.first}</h1><p>Du är inloggad som en exempelpatient.</p></div><div className="row">{fl.intyg && <button className="btn ghost" onClick={() => setDlg({ k: 'ask' })}>Begär intyg</button>}<a className="btn" href={`#${bookUrl({ b: 'aterbesok', m: p.clinicId, p: p.staffId })}`}>Boka återbesök</a></div></div></section>
      <section className="band portal"><div className="wrap">
        <div>
          <section className="next-visit">{n ? <><CalendarClock size={26} /><div><h2>{cap(fLong(n.date))} kl. {hm(n.start)}</h2><p>{treatment(n.treatmentId).name} hos {user(s, n.staffId).name}<br />{clinic(n.clinicId)?.address}, {clinic(n.clinicId)?.city}</p><div className="row"><button className="btn sage sm" onClick={() => setDlg({ k: 'move', a: n })}>Omboka</button><button className="btn onpine sm" onClick={() => setDlg({ k: 'cancel', a: n })}>Avboka</button></div></div></> : <><CalendarClock size={26} /><div><h2>Inget besök bokat</h2><p>Boka ett återbesök när det passar dig.</p></div></>}</section>

          <section><h2><FileText size={20} />Sjukskrivning och intyg</h2>
            {certs.length ? <ul className="rows">{certs.map((c) => { const now = sickNow(c); return (
              <li key={c.id}><div><b>{now && c.status === 'signerad' ? `${now.degree} procent till ${fShort(now.to)}` : `${fShort(c.periods[0].from)} till ${fShort(sickEnd(c))}`}</b><small>{c.status === 'signerad' ? `Hela perioden ${fShort(c.periods[0].from)} till ${fDate(sickEnd(c))}` : SICK_STATUS[c.status]}</small></div>{c.status === 'signerad' && <button className="btn ghost sm" onClick={() => setDlg({ k: 'cert', c })}><Printer size={15} />Visa intyg</button>}</li>) })}</ul> : <p className="empty">Du har inga intyg. Behöver du ett kan du begära det här ovanför.</p>}
          </section>

          <section><h2><Dumbbell size={20} />Dagens övningar</h2><ul className="rows ex">{EX.map(([a, b], i) => <li key={a}><label className="checkline"><input type="checkbox" checked={ex.includes(i)} onChange={() => setEx(ex.includes(i) ? ex.filter((x) => x !== i) : [...ex, i])} /><span><b>{a}</b><small>{b}</small></span></label></li>)}</ul><p className="fine">{ex.length === 3 ? 'Alla övningar klara för i dag.' : `${ex.length} av 3 klara i dag.`}</p></section>
        </div>
        <div>
          {fl.minasidor && <section className="painbox"><h2><LineChart size={20} />Hur ont har du i dag?</h2>{sent !== undefined ? <Done>Du skattade {sent} av 10. {user(s, p.staffId).name.split(' ')[0]} ser svaret i journalen.</Done> : <><div className="pain-in"><output>{pain}</output><div><input type="range" min="0" max="10" value={pain} aria-label="Smärta från 0 till 10" onChange={(e) => setPain(+e.target.value)} /><span><small>0, ingen smärta</small><small>10, värsta tänkbara</small></span></div></div><button className="btn" onClick={() => act('symptom', { id: p.id, value: pain })}>Skicka skattning</button></>}
            <PainChart notes={notesOf(s, p.id)} extra={sent} /></section>}
          <section><h2>Tidigare besök</h2><ul className="rows">{past.map((a) => <li key={a.id}><div><b>{treatment(a.treatmentId).name}</b><small>{cap(fDay(a.date))}, {user(s, a.staffId).name}</small></div><button className="btn ghost sm" onClick={() => setDlg({ k: 'att', a })}>Närvarointyg</button></li>)}</ul></section>
        </div>
      </div></section>
      {dlg?.k === 'cancel' && <Dialog title="Avboka besöket?" onClose={() => setDlg(null)} foot={<><button className="btn ghost" onClick={() => setDlg(null)}>Behåll tiden</button><button className="btn danger" onClick={() => { const id = act('status', { id: dlg.a.id, status: 'avbokad' }); setDlg(null); toast('Besöket är avbokat.', id) }}>Avboka</button></>}><p>{cap(fLong(dlg.a.date))} kl. {hm(dlg.a.start)}. Tiden går vidare till väntelistan. Avbokning är kostnadsfri fram till 24 timmar före besöket.</p></Dialog>}
      {dlg?.k === 'move' && <Move a={dlg.a} onClose={() => setDlg(null)} />}
      {dlg?.k === 'ask' && <Ask p={p} onClose={() => setDlg(null)} />}
      {dlg?.k === 'cert' && <Certificate sick={dlg.c} onClose={() => setDlg(null)} />}
      {dlg?.k === 'att' && <Certificate visit={dlg.a} onClose={() => setDlg(null)} />}
    </>
  )
}

export function Move({ a, onClose }) {
  const { s, act, toast } = useStore()
  const slots = firstSlots(s, { clinicId: a.clinicId, treatmentId: a.treatmentId, staffId: a.staffId }, 12)
  return <Dialog title="Välj en ny tid" onClose={onClose}><p>Lediga tider hos {user(s, a.staffId).name}.</p><div className="times wide-t">{slots.map((x) => <button key={x.date + x.start} onClick={() => { const id = act('move', { id: a.id, date: x.date, start: x.start, staffId: x.staffId }); onClose(); toast(`Ombokat till ${fDay(x.date)} kl. ${hm(x.start)}.`, id) }}><small>{cap(fDay(x.date))}</small><b>{hm(x.start)}</b></button>)}</div></Dialog>
}

function Ask({ p, onClose }) {
  const { act, toast } = useStore()
  const [f, setF] = useState({ from: addDays(TODAY, 1), days: '14', degree: '100', work: '', note: '' })
  const [err, setErr] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const send = () => {
    if (!f.note.trim()) return setErr('Beskriv kort vad du inte klarar på jobbet.')
    const a = area(p.area)
    act('sickAdd', { item: { id: uid('S'), patientId: p.id, clinicId: p.clinicId, staffId: p.staffId, icd: a.icd, dx: a.dx, periods: [{ from: f.from, to: addDays(f.from, +f.days - 1), degree: +f.degree }], work: f.work || 'Ej angivet', limits: f.note, note: f.note, status: 'begärd', doctorId: null } })
    onClose()
    toast('Din begäran är skickad till mottagningen.')
  }
  return (
    <Dialog title="Begär sjukskrivning eller intyg" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={send}>Skicka begäran</button></>}>
      <p>Din behandlare förbereder underlaget och en läkare bedömer det. Du får svar i Mina sidor.</p>
      <div className="two"><Field label="Från och med"><input type="date" value={f.from} min={addDays(TODAY, -7)} onChange={set('from')} /></Field><Field label="Hur länge?"><Select value={f.days} onChange={set('days')} options={[['7', 'En vecka'], ['14', 'Två veckor'], ['28', 'Fyra veckor']]} /></Field>
        <Field label="Omfattning"><Select value={f.degree} onChange={set('degree')} options={[['100', '100 procent'], ['75', '75 procent'], ['50', '50 procent'], ['25', '25 procent']]} /></Field><Field label="Ditt arbete"><input value={f.work} onChange={set('work')} placeholder="Till exempel butiksarbete" /></Field></div>
      <Field label="Vad klarar du inte på jobbet?" error={err}><textarea rows={3} value={f.note} onChange={(e) => { set('note')(e); setErr(null) }} /></Field>
    </Dialog>
  )
}
