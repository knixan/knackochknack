import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, CalendarPlus, Check, BellRing, Pencil } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { slotsOn, staffFor, user, firstSlots, fits } from '../lib/logic.js'
import { TODAY, addDays, cap, fDay, fLong, fWeekday, hm, isClosed, monday, parse, weekNo } from '../lib/dates.js'
import { TREATMENTS, AREAS, DAYS, ROLES, kr, treatment } from '../data/clinic.js'
import { Field, Select, Seg } from '../ui/kit.jsx'

const stamp = (iso, m) => `${iso.replaceAll('-', '')}T${hm(m).replace(':', '')}00`
function ics(a, c, t, u) {
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Knak och Knack//Mockup//SV', 'BEGIN:VEVENT', `UID:${a.id}@knakknack.exempel`, `DTSTAMP:${stamp(TODAY, 600)}`, `DTSTART:${stamp(a.date, a.start)}`, `DTEND:${stamp(a.date, a.start + a.len)}`, `SUMMARY:${t.name} hos ${u.name}`, `LOCATION:${c.address}\\, ${c.city}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const el = document.createElement('a')
  el.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }))
  el.download = 'knak-och-knack.ics'
  el.click()
  setTimeout(() => URL.revokeObjectURL(el.href), 1000)
}

export default function Booking({ r }) {
  const { s, act, toast } = useStore()
  const link = r.parts[0] === 'l' ? s.links.find((l) => l.slug === r.parts[1]) : null
  const q = r.q
  const isLink = r.parts[0] === 'l'
  const [clinicId, setClinic] = useState(link?.clinicId || q.m || 'ost')
  const [treatmentId, setTr] = useState(link?.treatmentId || q.b || 'nybesok')
  const [staffId, setStaff] = useState(link?.staffId || q.p || '')
  const [slot, setSlot] = useState(q.d && q.t ? { date: q.d, start: +q.t, staffId: q.p, len: treatment(q.b || 'nybesok').min, clinicId: q.m || 'ost' } : null)
  const [step, setStep] = useState(slot ? 3 : isLink || q.b ? 2 : 1)
  const [part, setPart] = useState('any')
  const [form, setForm] = useState({ name: '', birth: '', phone: '', email: '', area: q.o || 'landrygg', note: '', soft: false })
  const [err, setErr] = useState({})
  const [done, setDone] = useState(null)
  const [wl, setWl] = useState(false)
  const [wlDone, setWlDone] = useState(false)
  const [days, setDays] = useState([1, 2, 3, 4, 5])

  useEffect(() => { if (link) act('linkOpen', { id: link.id }) }, [])
  const query = { clinicId, treatmentId, staffId: staffId || null, part, days: link?.days }
  if (link && link.part !== 'any') query.part = link.part
  const first = useMemo(() => firstSlots(s, query, 1)[0], [clinicId, treatmentId, staffId, part])
  const [week, setWeek] = useState(() => monday(slot?.date || first?.date || TODAY))
  useEffect(() => { if (!slot) setWeek(monday(first?.date || TODAY)) }, [first?.date])
  const [date, setDate] = useState(null)
  const c = s.clinics.find((x) => x.id === clinicId)
  const t = treatment(treatmentId)
  const wdays = [0, 1, 2, 3, 4].map((i) => addDays(week, i))
  const count = wdays.map((d) => new Set(slotsOn(s, { ...query, date: d }).map((x) => x.start)).size)
  const sel = date && wdays.includes(date) ? date : slot && wdays.includes(slot.date) ? slot.date : wdays[count.findIndex((n) => n > 0)] || wdays[0]
  const times = useMemo(() => {
    const m = new Map()
    for (const x of slotsOn(s, { ...query, date: sel })) if (!m.has(x.start)) m.set(x.start, x)
    return [...m.values()]
  }, [s, sel, clinicId, treatmentId, staffId, part])
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setErr({ ...err, [k]: null }) }
  const next = (n) => { setStep(n); requestAnimationFrame(() => document.getElementById(`steg-${n}`)?.scrollIntoView({ block: 'start' })) }

  const check = () => {
    const e = {}
    if (form.name.trim().split(/\s+/).length < 2) e.name = 'Skriv både för- och efternamn.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.birth) || form.birth > TODAY) e.birth = 'Ange ditt födelsedatum.'
    if (form.phone.replace(/\D/g, '').length < 8) e.phone = 'Skriv ett telefonnummer med minst åtta siffror.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Skriv en e-postadress, till exempel namn@exempel.se.'
    setErr(e)
    const k = Object.keys(e)[0]
    if (k) document.getElementById(`bf-${k}`)?.focus()
    return !k
  }
  const person = (staff) => {
    const name = form.name.trim().replace(/\s+/g, ' ')
    const [f, ...l] = name.split(' ')
    const old = s.patients.find((p) => p.name.toLowerCase() === name.toLowerCase() && p.birth === form.birth)
    return old ? { id: old.id } : { id: `P${1001 + s.patients.length}`, first: f, last: l.join(' '), name, birth: form.birth, phone: form.phone, email: form.email, clinicId, staffId: staff, area: form.area, tags: form.soft ? ['ejmanip'] : [], portal: true, created: TODAY, isNew: true }
  }
  const submit = (e) => {
    e.preventDefault()
    if (!check()) return
    if (!fits(s, slot.staffId, slot.date, slot.start, t.min)) { toast('Tiden hann bli bokad. Välj en ny.'); setSlot(null); return next(2) }
    const p = person(slot.staffId)
    const appt = { id: uid('B'), patientId: p.id, clinicId, staffId: slot.staffId, treatmentId, date: slot.date, start: slot.start, len: t.min, status: 'bokad', source: link ? 'länk' : 'webb', note: form.note }
    act('book', { appt, patient: p.isNew ? p : null, linkId: link?.id })
    setDone(appt)
    window.scrollTo(0, 0)
  }
  const joinWl = (e) => {
    e.preventDefault()
    if (!check()) return
    const staff = staffId || staffFor(s, clinicId, treatmentId)[0].id
    const p = person(staff)
    if (p.isNew) act('patientAdd', { item: p })
    act('wlAdd', { item: { id: uid('W'), patientId: p.id, clinicId, treatmentId, staffId: staffId || null, days, part, prio: treatmentId === 'akut' ? 'akut' : 'normal', added: TODAY, status: 'väntar', declined: [] } })
    setWlDone(true)
    window.scrollTo(0, 0)
  }

  if (isLink && (!link || !link.active || link.expires < TODAY || (link.max && link.uses >= link.max)))
    if (!done) return <section className="receipt"><div><h1>Länken gäller inte längre</h1><p>Den kan ha gått ut eller använts färdigt. Du kan fortfarande boka som vanligt.</p><a className="btn lg" href="#/boka">Boka tid</a></div></section>
  if (wlDone) return <section className="receipt"><div><Check size={40} /><h1>Du står på väntelistan</h1><p>Vi skickar ett sms så snart en tid för {t.short.toLowerCase()} på {c.name} blir ledig. Den som svarar först i sin tur får tiden.</p><div className="row"><a className="btn" href="#/">Till startsidan</a><a className="btn ghost" href="#/admin/vantelista">Se väntelistan i journalsystemet</a></div></div></section>
  if (done) {
    const u = user(s, done.staffId)
    return (
      <section className="receipt"><div><Check size={40} /><h1>Din tid är bokad</h1>
        <p className="receipt-time">{cap(fLong(done.date))}<b>kl. {hm(done.start)}–{hm(done.start + done.len)}</b></p>
        <dl><dt>Besök</dt><dd>{t.name}, {kr(t.price)}</dd><dt>Behandlare</dt><dd>{u.name}</dd><dt>Plats</dt><dd>{c.address}, {c.city}</dd></dl>
        <p>I en riktig tjänst får du nu ett sms med bekräftelse. Avboka senast 24 timmar före besöket.</p>
        <div className="row"><button className="btn" onClick={() => ics(done, c, t, u)}><CalendarPlus size={18} />Lägg i kalendern</button><a className="btn ghost" href={`#/admin/kalender?d=${done.date}&m=${clinicId}`}>Se bokningen i journalsystemet</a></div></div></section>
    )
  }

  const details = (
    <>
      <div className="two duo"><Field label="För- och efternamn" error={err.name}><input id="bf-name" autoComplete="name" value={form.name} onChange={set('name')} /></Field>
        <Field label="Födelsedatum" error={err.birth}><input id="bf-birth" type="date" max={TODAY} autoComplete="bday" value={form.birth} onChange={set('birth')} /></Field>
        <Field label="Mobilnummer" error={err.phone}><input id="bf-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="E-post" error={err.email}><input id="bf-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} /></Field></div>
    </>
  )
  const summary = <><h2>Din bokning</h2><dl><dt>Besök</dt><dd>{t.name}<small>{t.min} minuter</small></dd><dt>Mottagning</dt><dd>{c.name}<small>{c.address}, {c.city}</small></dd><dt>Tid</dt><dd>{slot ? <>{cap(fDay(slot.date))} kl. {hm(slot.start)}<small>{user(s, slot.staffId)?.name}, {ROLES[user(s, slot.staffId)?.role]?.toLowerCase()}</small></> : 'Inte vald än'}</dd></dl><p className="sum-price"><span>Betalas efter besöket</span><b>{kr(t.price)}</b></p></>
  const Head = ({ n, title, sum }) => (
    <header id={`steg-${n}`}><h2>{title}</h2>{step > n && <><p>{sum}</p>{!(isLink && n === 1) && <button type="button" className="linkish" onClick={() => next(n)}><Pencil size={14} />Ändra</button>}</>}</header>
  )
  return (
    <>
      <section className="page-head slim"><div className="wrap"><h1>{link ? link.name : 'Boka tid'}</h1>{link && <p>Den här länken visar bara tider som passar just det här besöket.</p>}</div></section>
      <section className="band booking"><div className="wrap">
        <div className="steps">
          <section className={step === 1 ? 'cur' : ''}><Head n={1} title="Besök och mottagning" sum={`${t.name}, ${c.name}`} />
            {step === 1 && <div className="step-in">
              <fieldset><legend>Vad gäller besöket?</legend><div className="opts">{TREATMENTS.map((x) => <label key={x.id} className="opt"><input type="radio" name="beh" checked={x.id === treatmentId} onChange={() => { setTr(x.id); setStaff(''); setSlot(null) }} /><span><b>{x.name}</b><small>{x.min} min, {kr(x.price)}</small></span></label>)}</div></fieldset>
              <fieldset><legend>Vilken mottagning?</legend><div className="opts">{s.clinics.filter((x) => x.active).map((x) => <label key={x.id} className="opt"><input type="radio" name="mot" checked={x.id === clinicId} onChange={() => { setClinic(x.id); setStaff(''); setSlot(null) }} /><span><b>{x.name}</b><small>{x.address}, {x.city}</small></span></label>)}</div></fieldset>
              <button className="btn lg" onClick={() => next(2)}>Välj tid</button></div>}
          </section>

          <section className={step === 2 ? 'cur' : ''}><Head n={2} title="Tid och behandlare" sum={slot && `${cap(fLong(slot.date))} kl. ${hm(slot.start)}, ${user(s, slot.staffId)?.name}`} />
            {step === 2 && <div className="step-in">
              <div className="two">{link?.staffId ? <p className="fixed">Hos {user(s, link.staffId).name}</p> : <Field label="Behandlare"><Select value={staffId} onChange={(e) => { setStaff(e.target.value); setSlot(null); setDate(null) }} options={[['', 'Vem som helst'], ...staffFor(s, clinicId, treatmentId).map((u) => [u.id, u.name])]} /></Field>}
                <div className="field"><span className="lab">Tid på dagen</span><Seg label="Tid på dagen" value={part} onChange={(v) => { setPart(v); setDate(null) }} options={[['any', 'Alla'], ['fm', 'Förmiddag'], ['em', 'Eftermiddag']]} /></div></div>
              <div className="wk"><button className="icon-btn" aria-label="Föregående vecka" disabled={week <= monday(TODAY)} onClick={() => { setWeek(addDays(week, -7)); setDate(null) }}><ChevronLeft /></button><b>Vecka {weekNo(week)}</b><button className="icon-btn" aria-label="Nästa vecka" onClick={() => { setWeek(addDays(week, 7)); setDate(null) }}><ChevronRight /></button></div>
              <div className="wdays">{wdays.map((d, i) => <button key={d} aria-pressed={d === sel} disabled={!count[i]} onClick={() => setDate(d)}><small>{fWeekday(d)}</small><b>{parse(d).getDate()}</b><span>{isClosed(d) ? 'Stängt' : d < TODAY ? '' : count[i] ? `${count[i]} ${count[i] === 1 ? 'tid' : 'tider'}` : 'Fullt'}</span></button>)}</div>
              {times.length ? <><h3>{cap(fLong(sel))}</h3><div className="times">{times.map((x) => <button key={x.start} onClick={() => { setSlot(x); next(3) }}><b>{hm(x.start)}</b><small>{user(s, x.staffId).name.split(' ')[0]}</small></button>)}</div></> : <p className="empty">Inga lediga tider den här veckan. Prova nästa vecka eller ställ dig på väntelistan.</p>}
              {!link && !wl && s.flags[clinicId]?.vantelista && <button className="wl-cta" onClick={() => setWl(true)}><BellRing size={20} /><span><b>Passar ingen tid?</b>Ställ dig på väntelistan, så erbjuds du nästa avbokning.</span></button>}
              {wl && <form className="wl-form" onSubmit={joinWl} noValidate><h3>Väntelista för {t.short.toLowerCase()} på {c.name}</h3>
                <fieldset><legend>Dagar som passar</legend><div className="chips">{DAYS.map((d, i) => <label key={d}><input type="checkbox" checked={days.includes(i + 1)} onChange={() => setDays((x) => (x.includes(i + 1) ? (x.length > 1 ? x.filter((y) => y !== i + 1) : x) : [...x, i + 1].sort()))} /><span>{d}</span></label>)}</div></fieldset>
                {details}<button className="btn">Ställ mig på väntelistan</button></form>}
            </div>}
          </section>

          <section className={step === 3 ? 'cur' : ''}><Head n={3} title="Dina uppgifter" />
            {step === 3 && <form className="step-in" onSubmit={submit} noValidate>
              {details}
              <Field label="Var sitter besvären?"><Select value={form.area} onChange={set('area')} options={AREAS.map((a) => [a.id, a.name])} /></Field>
              <Field label="Något vi bör veta?" hint="Frivilligt. Till exempel graviditet, tidigare operation eller mediciner."><textarea rows={3} value={form.note} onChange={set('note')} /></Field>
              <label className="checkline"><input type="checkbox" checked={form.soft} onChange={set('soft')} /><span>Jag vill inte ha behandling som knäcker leder</span></label>
              <div className="sum in-form">{summary}</div>
              <button className="btn lg">Bekräfta bokningen</button></form>}
          </section>
        </div>
        <aside className="sum">{summary}</aside>
      </div></section>
    </>
  )
}
