import { useState } from 'react'
import { FileText, PhoneCall, BellRing, PenLine, Check, UserRoundCheck, Play } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { onDate, patient, user, needsNote, notesOf, occupancy, live } from '../lib/logic.js'
import { NOW, TODAY, age, cap, fDay, fLong, fShort, hm, relDay } from '../lib/dates.js'
import { ME, isClinical, treatment } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Avatar } from '../ui/Photo.jsx'
import { Meter, Select, Status, Tags } from '../ui/kit.jsx'
import { Visit } from './BookingDialogs.jsx'

export default function Today() {
  const { s, act, toast } = useStore()
  const { clinicId } = useClinic()
  const staff = s.users.filter((u) => u.clinicId === clinicId && isClinical(u) && u.active)
  const [who, setWho] = useState(null)
  const [open, setOpen] = useState(null)
  const me = staff.find((u) => u.id === who) || staff.find((u) => u.id === ME) || staff[0]
  if (!me) return <><Head title="I dag" text="Mottagningen har inga behandlare än. Lägg till dem i Superadmin." /></>
  const list = onDate(s, TODAY).filter((a) => a.staffId === me.id && a.status !== 'avbokad').sort((a, b) => a.start - b.start)
  const real = list.filter((a) => a.status !== 'block')
  const cur = real.find((a) => a.status === 'pagar')
  const next = real.find((a) => ['bokad', 'ankommen'].includes(a.status))
  const main = cur || next
  const p = main && patient(s, main.patientId)
  const prev = p && notesOf(s, p.id)[0]
  const first = me.name.split(' ')[0]

  const todo = [
    ...real.filter((a) => needsNote(s, a)).map((a) => ({ k: `n${a.id}`, icon: PenLine, t: `Skriv anteckning för ${patient(s, a.patientId).name}`, d: `${treatment(a.treatmentId).short} kl. ${hm(a.start)}`, href: `#/admin/patienter/${a.patientId}?ny=${a.id}`, b: 'Skriv' })),
    ...s.sick.filter((x) => x.clinicId === clinicId && x.status === 'begärd').map((x) => ({ k: x.id, icon: FileText, t: `${patient(s, x.patientId).name} har begärt intyg`, d: `Från ${fShort(x.periods[0].from)}, ${x.periods[0].degree} procent`, href: '#/admin/intyg', b: 'Granska' })),
    ...s.waitlist.filter((w) => w.clinicId === clinicId && w.status === 'erbjuden').map((w) => ({ k: w.id, icon: BellRing, t: `${patient(s, w.patientId).name} har fått ett erbjudande`, d: `${cap(fDay(w.offer.date))} kl. ${hm(w.offer.start)}, inväntar svar`, href: '#/admin/vantelista', b: 'Visa' })),
    ...s.followups.filter((f) => f.clinicId === clinicId && f.status === 'öppen' && f.due <= TODAY && (f.staffId === me.id || me.id === ME)).map((f) => ({ k: f.id, icon: PhoneCall, late: f.due < TODAY, t: `${f.type}: ${patient(s, f.patientId).name}`, d: f.note, fu: f.id, href: `#/admin/patienter/${f.patientId}` })),
  ]
  const setSt = (id, status, text) => { const u = act('status', { id, status }); toast(text, u) }
  return (
    <>
      <Head title={me.id === ME ? 'God morgon, Elsa' : `Dagen för ${first}`} text={`${cap(fLong(TODAY))}. ${real.length} besök, ${real.filter((a) => a.status === 'klar').length} klara.${next ? ` Nästa patient kl. ${hm(next.start)}.` : ''}`}>
        <Select aria-label="Visa dagen för" value={me.id} onChange={(e) => setWho(e.target.value)} options={staff.map((u) => [u.id, u.name])} />
      </Head>
      <div className="today">
        <section className="day">
          <ol>
            {list.map((a, i) => {
              if (a.status === 'block') return <li key={a.id} className="d-row blk"><time>{hm(a.start)}</time><span>{a.note || 'Frånvaro'}, till {hm(a.start + a.len)}</span></li>
              const pt = patient(s, a.patientId)
              const lunch = a.start >= 780 && (i === 0 || list[i - 1].start < 720)
              const row = a === main ? (
                <li key={a.id} className="now-card">
                  <div className="nc-top"><time>{hm(a.start)}–{hm(a.start + a.len)}</time><Status s={a.status} /></div>
                  <div className="nc-p"><Avatar name={pt.name} size={52} /><div><h2>{pt.name}</h2><p>{age(pt.birth)} år, {treatment(a.treatmentId).name.toLowerCase()}</p></div></div>
                  <Tags p={pt} />
                  {prev && <blockquote><b>Senast, {fShort(prev.date)}</b>{prev.s} {prev.p}</blockquote>}
                  <div className="row"><a className="btn sage" href={`#/admin/patienter/${pt.id}${a.status === 'pagar' ? `?ny=${a.id}` : ''}`}><FileText size={17} />Öppna journal</a>
                    {a.status === 'pagar' ? <button className="btn onpine" onClick={() => setSt(a.id, 'klar', `Besöket med ${pt.name} är klart.`)}><Check size={17} />Avsluta besöket</button>
                      : <button className="btn onpine" onClick={() => setSt(a.id, 'pagar', `Besöket med ${pt.name} har börjat.`)}><Play size={17} />Starta besöket</button>}</div>
                </li>
              ) : (
                <li key={a.id} className={`d-row ${a.status}`}><time>{hm(a.start)}</time><button className="d-main" onClick={() => setOpen(a.id)}><b>{pt.name}</b><small>{treatment(a.treatmentId).short}, {a.len} min</small></button><Tags p={pt} max={1} />
                  {a.status === 'bokad' && a.start - NOW < 60 ? <button className="btn ghost sm" onClick={() => setSt(a.id, 'ankommen', `${pt.name} är i väntrummet.`)}><UserRoundCheck size={15} />Checka in</button> : <Status s={a.status} />}</li>
              )
              return lunch ? [<li key="l" className="d-row blk"><time>12:00</time><span>Lunch</span></li>, row] : row
            })}
          </ol>
          {!list.length && <p className="empty">Inga besök i dag.</p>}
        </section>
        <div className="today-r">
          <section className="card"><h2>Att göra <em>{todo.length}</em></h2>
            <ul className="todo">{todo.map((t) => <li key={t.k}><t.icon size={18} /><div><a href={t.href}><b>{t.t}</b></a><small className={t.late ? 'late' : ''}>{t.late && 'Försenad. '}{t.d}</small></div>{t.fu ? <button className="btn ghost sm" onClick={() => { const u = act('fuPatch', { id: t.fu, patch: { status: 'klar' } }); toast('Uppföljningen är klar.', u) }}>Klar</button> : <a className="btn ghost sm" href={t.href}>{t.b}</a>}</li>)}</ul>
            {!todo.length && <p className="empty">Allt är gjort. Bra jobbat.</p>}</section>
          <section className="card"><h2>Beläggning i dag</h2><ul className="occ">{staff.map((u) => { const o = occupancy(s, TODAY, [u.id]); return <li key={u.id}><span>{u.name}</span><Meter v={o} label={u.name} /><b>{Math.round(o * 100)} %</b></li> })}</ul></section>
        </div>
      </div>
      {open && <Visit id={open} onClose={() => setOpen(null)} />}
    </>
  )
}
