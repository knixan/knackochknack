import { useState } from 'react'
import { Plus, Send, Check, X, Zap } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { firstSlots, matches, patient, user } from '../lib/logic.js'
import { TODAY, cap, diffDays, fDay, hm } from '../lib/dates.js'
import { DAYS, PARTS, TREATMENTS, treatment, isClinical } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Dialog, Field, PatientPicker, Select, Switch } from '../ui/kit.jsx'
import { Avatar } from '../ui/Photo.jsx'

const wish = (s, w) => `${w.days.length === 5 ? 'Alla vardagar' : cap(w.days.map((d) => DAYS[d - 1]).join(', '))}, ${PARTS[w.part].toLowerCase()}${w.staffId ? `, hos ${user(s, w.staffId).name}` : ''}`

export default function Waitlist() {
  const { s, act, toast, get } = useStore()
  const { clinicId } = useClinic()
  const [add, setAdd] = useState(false)
  const list = s.waitlist.filter((w) => w.clinicId === clinicId)
  const offers = list.filter((w) => w.status === 'erbjuden')
  const wait = list.filter((w) => w.status === 'väntar').sort((a, b) => (a.prio === 'akut' ? 0 : 1) - (b.prio === 'akut' ? 0 : 1) || a.added.localeCompare(b.added))
  const best = (w) => firstSlots(s, { clinicId, treatmentId: w.treatmentId, staffId: w.staffId, part: w.part, days: w.days }, 6).find((x) => !w.declined.includes(`${x.staffId}|${x.date}|${x.start}`))
  const accept = (w) => { const u = act('accept', { id: w.id, apptId: uid('B') }); toast(`${patient(s, w.patientId).name} är bokad ${fDay(w.offer.date)} kl. ${hm(w.offer.start)}.`, u) }
  const decline = (w) => {
    const u = act('decline', { id: w.id })
    const n = get().waitlist.find((x) => x.offer && x.offer.start === w.offer.start && x.offer.date === w.offer.date && x.offer.staffId === w.offer.staffId)
    toast(n ? `Tiden gick vidare till ${patient(s, n.patientId).name}.` : 'Ingen annan på listan passar tiden. Den är ledig att boka.', u)
  }
  return (
    <>
      <Head title="Väntelista" text="När ett besök avbokas erbjuds tiden till den som står på tur och kan komma."><button className="btn" onClick={() => setAdd(true)}><Plus size={17} />Lägg till patient</button></Head>
      <div className={`auto ${s.settings.autoWaitlist ? 'on' : ''}`}><Zap size={22} /><div><b>Automatiska erbjudanden är {s.settings.autoWaitlist ? 'på' : 'av'}</b><p>Akuta besvär går först, därefter längst väntetid. Vi kontrollerar besökstyp, veckodag, tid på dagen och önskad behandlare.</p></div><Switch label="Automatiska erbjudanden" on={s.settings.autoWaitlist} onChange={(v) => act('setting', { key: 'autoWaitlist', value: v })} /></div>
      {offers.length > 0 && <section className="offers"><h2>Väntar på svar</h2><ul>{offers.map((w) => { const p = patient(s, w.patientId); return (
        <li key={w.id}><div><b>{p.name}</b><p>{treatment(w.treatmentId).short}, {fDay(w.offer.date)} kl. {hm(w.offer.start)} hos {user(s, w.offer.staffId).name}</p><small>Sms skickat. Tiden hålls i 30 minuter.</small></div><div className="row"><button className="btn sage sm" onClick={() => accept(w)}><Check size={16} />Patienten tackar ja</button><button className="btn onpine sm" onClick={() => decline(w)}><X size={16} />Tackar nej</button></div></li>) })}</ul></section>}
      <section className="card"><h2>I kö <em>{wait.length}</em></h2>{wait.length ? <ol className="queue">{wait.map((w) => { const p = patient(s, w.patientId); const x = best(w); return (
        <li key={w.id}><Avatar name={p.name} size={42} /><div className="q-main"><a href={`#/admin/patienter/${p.id}`}><b>{p.name}</b></a>{w.prio === 'akut' && <span className="tag t-red">Akut</span>}<p>{treatment(w.treatmentId).name}</p><small>{wish(s, w)}. {diffDays(w.added, TODAY) === 0 ? 'Tillagd i dag.' : `Har väntat ${diffDays(w.added, TODAY)} ${diffDays(w.added, TODAY) === 1 ? 'dag' : 'dagar'}.`}</small></div>
          <div className="q-slot">{x ? <><span>Bästa lediga tid<b>{cap(fDay(x.date))} {hm(x.start)}</b></span><button className="btn ghost sm" onClick={() => { const u = act('offer', { id: w.id, offer: x }); toast(`Erbjudande skickat till ${p.name}.`, u) }}><Send size={15} />Erbjud</button></> : <span>Ingen ledig tid ännu</span>}<button className="icon-btn" aria-label={`Ta bort ${p.name} från väntelistan`} onClick={() => { const u = act('wlRemove', { id: w.id }); toast(`${p.name} är borttagen från väntelistan.`, u) }}><X size={17} /></button></div></li>) })}</ol> : <p className="empty">Ingen väntar just nu.</p>}</section>
      {add && <Add onClose={() => setAdd(false)} />}
    </>
  )
}

function Add({ onClose }) {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const [pid, setPid] = useState(null)
  const [f, setF] = useState({ treatmentId: 'aterbesok', staffId: '', part: 'any', prio: 'normal', days: [1, 2, 3, 4, 5] })
  const [err, setErr] = useState('')
  const staff = s.users.filter((u) => u.clinicId === clinicId && u.role === treatment(f.treatmentId).role)
  const save = () => {
    if (!pid) return setErr('Välj en patient.')
    const u = act('wlAdd', { item: { id: uid('W'), patientId: pid, clinicId, ...f, staffId: f.staffId || null, added: TODAY, status: 'väntar', declined: [] } })
    onClose(); toast('Patienten står på väntelistan.', u)
  }
  return (
    <Dialog side title="Lägg till på väntelistan" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>Lägg till</button></>}>
      <PatientPicker value={pid} onChange={setPid} clinicId={clinicId} error={err} />
      <Field label="Besök"><Select value={f.treatmentId} onChange={(e) => setF({ ...f, treatmentId: e.target.value, staffId: '' })} options={TREATMENTS.map((t) => [t.id, t.name])} /></Field>
      <Field label="Behandlare"><Select value={f.staffId} onChange={(e) => setF({ ...f, staffId: e.target.value })} options={[['', 'Vem som helst'], ...staff.map((u) => [u.id, u.name])]} /></Field>
      <DayChips value={f.days} onChange={(days) => setF({ ...f, days })} />
      <div className="two"><Field label="Tid på dagen"><Select value={f.part} onChange={(e) => setF({ ...f, part: e.target.value })} options={Object.entries(PARTS)} /></Field><Field label="Prioritet"><Select value={f.prio} onChange={(e) => setF({ ...f, prio: e.target.value })} options={[['normal', 'Normal'], ['akut', 'Akut']]} /></Field></div>
    </Dialog>
  )
}
export const DayChips = ({ value, onChange }) => (
  <fieldset><legend>Dagar</legend><div className="chips">{DAYS.map((d, i) => <label key={d}><input type="checkbox" checked={value.includes(i + 1)} onChange={() => onChange(value.includes(i + 1) ? (value.length > 1 ? value.filter((x) => x !== i + 1) : value) : [...value, i + 1].sort())} /><span>{d}</span></label>)}</div></fieldset>
)
