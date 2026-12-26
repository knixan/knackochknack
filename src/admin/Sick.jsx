import { useState } from 'react'
import { Plus, Trash2, FileCheck2, Info } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { patient, user, sickEnd, sickNow, SICK_STATUS } from '../lib/logic.js'
import { TODAY, addDays, cap, diffDays, fDate, fDay, fShort, hm, monday, weekNo } from '../lib/dates.js'
import { AREAS, ME, area, treatment } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Dialog, Field, PatientPicker, Seg, Select, Table } from '../ui/kit.jsx'
import { Certificate } from '../ui/Certificate.jsx'

export default function Sick() {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const [tab, setTab] = useState('sjuk')
  const [dlg, setDlg] = useState(null)
  const list = s.sick.filter((x) => x.clinicId === clinicId && x.status !== 'avslagen')
  const wait = list.filter((x) => x.status !== 'signerad')
  const signed = list.filter((x) => x.status === 'signerad').sort((a, b) => sickEnd(a).localeCompare(sickEnd(b)))
  const from = addDays(monday(TODAY), -21)
  const W = 56
  const pos = (d) => (Math.max(0, Math.min(W, diffDays(from, d))) / W) * 100
  const noShow = s.appts.filter((a) => a.clinicId === clinicId && a.status === 'utebliven' && a.date >= addDays(TODAY, -30)).reverse()
  const patch = (x, p, t, by) => { const u = act('sickPatch', { id: x.id, patch: p, ...(by && { by }) }); toast(t, u) }
  const doc = s.users.find((u) => u.clinicId === clinicId && u.role === 'lakare')
  return (
    <>
      <Head title="Frånvaro och intyg" text="Sjukskrivningar, närvarointyg och uteblivna besök."><button className="btn" onClick={() => setDlg({ k: 'new' })}><Plus size={17} />Ny sjukskrivning</button></Head>
      <Seg label="Visa" value={tab} onChange={setTab} options={[['sjuk', 'Sjukskrivningar'], ['ute', `Uteblivna besök (${noShow.length})`]]} />
      {tab === 'sjuk' ? <>
        {wait.length > 0 && <section className="card"><h2>Behöver åtgärd <em>{wait.length}</em></h2><ul className="rows">{wait.map((x) => { const p = patient(s, x.patientId); return (
          <li key={x.id}><div><b><a href={`#/admin/patienter/${p.id}`}>{p.name}</a></b><small>{fShort(x.periods[0].from)} till {fShort(sickEnd(x))}, {x.periods.map((q) => `${q.degree} %`).join(', sedan ')}. {x.dx} ({x.icd})</small>{x.note && <small>”{x.note}”</small>}</div><span className={`pill k-${x.status}`}>{SICK_STATUS[x.status]}</span>
            <div className="row">{x.status === 'läkare' ? <button className="btn sage sm" onClick={() => setDlg({ k: 'sign', x })}><FileCheck2 size={15} />Låt läkaren signera</button> : <button className="btn sage sm" onClick={() => setDlg({ k: 'new', x })}>Förbered underlag</button>}<button className="btn ghost sm" onClick={() => patch(x, { status: 'avslagen' }, 'Begäran är avböjd.')}>Avböj</button></div></li>) })}</ul></section>}
        <section className="card"><h2>Pågående och avslutade</h2>
          <div className="gantt"><div className="g-in"><div className="g-h"><span />{<div>{Array.from({ length: 8 }, (_, i) => <span key={i} style={{ left: `${(i / 8) * 100}%` }}>v. {weekNo(addDays(from, i * 7))}</span>)}</div>}</div>
            {signed.map((x) => { const p = patient(s, x.patientId); const n = sickNow(x); return (
              <div className="g-r" key={x.id}><button onClick={() => setDlg({ k: 'cert', x })}><b>{p.name}</b><small>{n ? `${n.degree} % till ${fShort(n.to)}` : `Avslutad ${fShort(sickEnd(x))}`}</small></button>
                <div>{x.periods.filter((q) => q.to >= from).map((q) => { const l = pos(q.from); const w = pos(addDays(q.to, 1)) - l; return <i key={q.from} className={`d${q.degree}`} style={{ left: `${l}%`, width: `calc(${w}% - 2px)` }} title={`${q.degree} procent, ${fDate(q.from)} till ${fDate(q.to)}`}>{w > 7 ? `${q.degree} %` : ''}</i> })}<u style={{ left: `${pos(TODAY)}%` }} /></div></div>) })}</div></div>
          {!signed.length && <p className="empty">Inga signerade sjukskrivningar.</p>}<p className="fine">Lodräta linjen är i dag. Mörkare fält betyder högre omfattning. Välj ett namn för att visa intyget.</p></section>
      </> : <section className="card flush"><Table rows={noShow} empty="Inga uteblivna besök de senaste 30 dagarna." cols={[
        { h: 'Patient', main: true, r: (a) => <a href={`#/admin/patienter/${a.patientId}`}><b>{patient(s, a.patientId).name}</b></a> }, { h: 'Tid', r: (a) => `${cap(fDay(a.date))}, ${hm(a.start)}` }, { h: 'Besök', r: (a) => treatment(a.treatmentId).short }, { h: 'Behandlare', r: (a) => user(s, a.staffId).name },
        { h: 'Uppföljning', r: (a) => { const has = s.followups.some((f) => f.id === `F-${a.id}` || f.id === `U-${a.id}`); return has ? 'Skapad' : <button className="btn ghost sm" onClick={() => { const u = act('fuAdd', { item: { id: `U-${a.id}`, patientId: a.patientId, clinicId, staffId: a.staffId, due: TODAY, type: 'Ring upp', note: `Uteblev ${fDay(a.date)}.`, status: 'öppen' } }); toast('Uppföljning skapad för i dag.', u) }}>Följ upp</button> } }]} /></section>}
      {dlg?.k === 'new' && <SickDialog item={dlg.x} onClose={() => setDlg(null)} />}
      {dlg?.k === 'sign' && <SignDialog x={dlg.x} doctor={user(s, dlg.x.doctorId || doc?.id)} onClose={() => setDlg(null)} onSign={(d) => { patch(dlg.x, { status: 'signerad', doctorId: d.id }, `Signerat av ${d.name}.`, d.name); setDlg(null) }} />}
      {dlg?.k === 'cert' && <Certificate sick={dlg.x} onClose={() => setDlg(null)} />}
    </>
  )
}

// Bara läkare får signera intyg, så signeringen görs i läkarens namn och inte den inloggades.
function SignDialog({ x, doctor, onSign, onClose }) {
  const { s } = useStore()
  return (
    <Dialog title="Läkaren signerar" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button>{doctor && <button className="btn" onClick={() => onSign(doctor)}>Signera som {doctor.name}</button>}</>}>
      {doctor ? <><p>Intyget för {patient(s, x.patientId).name} gäller {fDate(x.periods[0].from)} till {fDate(sickEnd(x))}. {doctor.name} är läkare på mottagningen och signerar med sin egen legitimation.</p>
        <p className="fine">I mockupen räcker det att klicka på knappen.</p></> : <p>Mottagningen har ingen läkare som kan signera.</p>}
    </Dialog>
  )
}

export function SickDialog({ item, patientId, onClose }) {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const [pid, setPid] = useState(item?.patientId || patientId || null)
  const p = pid && patient(s, pid)
  const cid = p?.clinicId || clinicId
  const docs = s.users.filter((u) => u.role === 'lakare' && u.clinicId === cid)
  const [icd, setIcd] = useState(item?.icd || '')
  const [periods, setPeriods] = useState(item?.periods || [{ from: TODAY, to: addDays(TODAY, 13), degree: 100 }])
  const [f, setF] = useState({ work: item?.work || '', limits: item?.limits || '' })
  const [doc, setDoc] = useState('')
  const [err, setErr] = useState({})
  const code = icd || (p ? area(p.area).icd : 'M54.5')
  const total = diffDays(periods[0].from, periods.at(-1).to) + 1
  const upd = (i, k, v) => setPeriods(periods.map((q, j) => (j === i ? { ...q, [k]: v } : q)))
  const save = () => {
    const e = {}
    if (!pid) e.p = 'Välj en patient.'
    if (!f.limits.trim()) e.limits = 'Beskriv vad patienten inte klarar i sitt arbete.'
    if (periods.some((q, i) => !q.from || !q.to || q.to < q.from || (i && q.from <= periods[i - 1].to))) e.per = 'Perioderna måste följa på varandra, med slutdatum efter startdatum.'
    setErr(e)
    if (Object.keys(e).length) return
    const data = { patientId: pid, clinicId: cid, staffId: ME, icd: code, dx: AREAS.find((a) => a.icd === code).dx, periods: periods.map((q) => ({ ...q, degree: +q.degree })), work: f.work || 'Ej angivet', limits: f.limits, doctorId: doc || docs[0]?.id, status: 'läkare' }
    const u = item ? act('sickPatch', { id: item.id, patch: data }) : act('sickAdd', { item: { id: uid('S'), ...data } })
    onClose(); toast('Underlaget är skickat till läkaren.', u)
  }
  return (
    <Dialog side title="Underlag för sjukskrivning" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>Skicka till läkare</button></>}>
      <PatientPicker value={pid} onChange={setPid} clinicId={clinicId} error={err.p} />
      <Field label="Diagnos"><Select value={code} onChange={(e) => setIcd(e.target.value)} options={AREAS.map((a) => [a.icd, `${a.icd} ${a.dx}`])} /></Field>
      <fieldset><legend>Perioder</legend>{periods.map((q, i) => <div className="period" key={i}><input type="date" aria-label="Från" value={q.from} onChange={(e) => upd(i, 'from', e.target.value)} /><input type="date" aria-label="Till" value={q.to} onChange={(e) => upd(i, 'to', e.target.value)} /><Select aria-label="Omfattning" value={q.degree} onChange={(e) => upd(i, 'degree', +e.target.value)} options={[[100, '100 %'], [75, '75 %'], [50, '50 %'], [25, '25 %']]} />{periods.length > 1 && <button className="icon-btn" aria-label="Ta bort perioden" onClick={() => setPeriods(periods.filter((_, j) => j !== i))}><Trash2 size={16} /></button>}</div>)}
        {err.per && <span className="err">{err.per}</span>}
        <button className="linkish" onClick={() => { const l = periods.at(-1); setPeriods([...periods, { from: addDays(l.to, 1), to: addDays(l.to, 14), degree: Math.max(25, l.degree - 25) }]) }}><Plus size={15} />Lägg till nedtrappning</button></fieldset>
      <p className="note-i"><Info size={17} />{total > 7 ? `${total} dagar totalt. Läkarintyg behövs normalt från dag 8.` : `${total} dagar totalt. De första sju dagarna räcker normalt patientens egen sjukanmälan.`}</p>
      <Field label="Arbete"><input value={f.work} onChange={(e) => setF({ ...f, work: e.target.value })} placeholder="Till exempel undersköterska, tunga lyft" /></Field>
      <Field label="Vad begränsar patienten i arbetet?" error={err.limits}><textarea rows={3} value={f.limits} onChange={(e) => setF({ ...f, limits: e.target.value })} /></Field>
      <Field label="Läkare som bedömer"><Select value={doc} onChange={(e) => setDoc(e.target.value)} options={docs.map((u) => [u.id, u.name])} /></Field>
    </Dialog>
  )
}
