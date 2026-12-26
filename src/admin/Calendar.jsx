import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { fits, occupancy, onDate, patient, STATUS } from '../lib/logic.js'
import { NOW, TODAY, addDays, cap, fDay, fLong, fMonth, fWeekday, hm, isClosed, monday, parse, toISO, weekNo } from '../lib/dates.js'
import { ME, ROLES, isClinical, treatment } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Seg, Select } from '../ui/kit.jsx'
import { Avatar } from '../ui/Photo.jsx'
import { Visit } from './BookingDialogs.jsx'

const PX = 1.4
export default function Calendar({ r }) {
  const { s, act, toast } = useStore()
  const { clinicId, openBook } = useClinic()
  const [view, setView] = useState('dag')
  const [date, setDate] = useState(r.q.d || TODAY)
  const [open, setOpen] = useState(null)
  const staff = s.users.filter((u) => u.clinicId === clinicId && isClinical(u) && u.active)
  const [sid, setSid] = useState(ME)
  const one = staff.find((u) => u.id === sid) || staff[0]
  const drag = useRef(null)
  const box = useRef(null)
  useEffect(() => { if (box.current && date === TODAY) box.current.scrollTop = 0 }, [view])
  const shift = (n) => {
    if (view === 'dag') { let d = addDays(date, n); while (isClosed(d)) d = addDays(d, n); setDate(d) }
    if (view === 'vecka') setDate(addDays(monday(date), 7 * n))
    if (view === 'manad') { const x = parse(date); setDate(toISO(new Date(x.getFullYear(), x.getMonth() + n, 1, 12))) }
  }
  const title = view === 'dag' ? cap(fLong(date)) : view === 'vecka' ? `Vecka ${weekNo(date)}` : cap(fMonth(date))
  const cols = view === 'dag' ? staff.map((u) => ({ key: u.id, date, u })) : [0, 1, 2, 3, 4].map((i) => ({ key: i, date: addDays(monday(date), i), u: one }))

  const at = (e, c) => Math.round(((e.clientY - e.currentTarget.getBoundingClientRect().top) / PX + 480) / 15) * 15
  const drop = (e, c) => {
    e.preventDefault()
    const { a, off } = drag.current || {}
    if (!a) return
    const start = Math.round(((e.clientY - e.currentTarget.getBoundingClientRect().top - off) / PX + 480) / 15) * 15
    drag.current = null
    if (start === a.start && c.u.id === a.staffId && c.date === a.date) return
    if (c.u.role !== treatment(a.treatmentId).role) return toast(`${c.u.name} gör inte besökstypen ${treatment(a.treatmentId).short.toLowerCase()}.`)
    if (c.date < TODAY || (c.date === TODAY && start < NOW)) return toast('Det går inte att flytta till en tid som har passerat.')
    if (!fits(s, c.u.id, c.date, start, a.len, a.id)) return toast('Tiden är upptagen eller utanför öppettiderna.')
    const u = act('move', { id: a.id, date: c.date, start, staffId: c.u.id })
    toast(`Flyttat till ${fDay(c.date)} kl. ${hm(start)}.`, u)
  }
  return (
    <>
      <Head title="Kalender"><Seg label="Vy" value={view} onChange={setView} options={[['dag', 'Dag'], ['vecka', 'Vecka'], ['manad', 'Månad']]} /></Head>
      <div className="cal-bar"><button className="btn ghost sm" onClick={() => setDate(TODAY)}>I dag</button><button className="icon-btn" aria-label="Föregående" onClick={() => shift(-1)}><ChevronLeft /></button><button className="icon-btn" aria-label="Nästa" onClick={() => shift(1)}><ChevronRight /></button><h2>{title}</h2>
        {view === 'vecka' && <Select aria-label="Behandlare" value={one?.id} onChange={(e) => setSid(e.target.value)} options={staff.map((u) => [u.id, u.name])} />}
        {view !== 'manad' && <div className="legend">{['bokad', 'ankommen', 'pagar', 'klar', 'utebliven'].map((k) => <span key={k} className={`status s-${k}`}><i />{STATUS[k]}</span>)}</div>}</div>
      {!staff.length ? <p className="empty">Mottagningen har inga behandlare än.</p> : view === 'manad' ? <Month date={date} staff={staff} pick={(d) => { setDate(d); setView('dag') }} /> : (
        <div className="cal" ref={box} style={{ '--n': cols.length, '--c': view === 'dag' ? '174px' : '150px' }}>
          <div className="cal-h"><span />{cols.map((c) => <div key={c.key} className={view === 'vecka' && c.date === TODAY ? 'tod' : ''}>{view === 'dag' ? <><Avatar name={c.u.name} id={c.u.id} size={30} /><span><b>{c.u.name}</b><small>{ROLES[c.u.role].replace('Leg. ', '')}</small></span></> : <button onClick={() => { setDate(c.date); setView('dag') }}><b>{cap(fDay(c.date))}</b></button>}</div>)}</div>
          <div className="cal-b" style={{ height: 540 * PX }}>
            <div className="hrs">{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ top: i * 60 * PX }}>{hm(480 + i * 60)}</span>)}</div>
            {cols.map((c) => {
              const shut = isClosed(c.date)
              return (
                <div key={c.key} className={`col ${shut ? 'shut' : ''}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, c)}
                  onClick={(e) => { if (e.target !== e.currentTarget || shut) return; const m = at(e, c); if (c.date < TODAY || (c.date === TODAY && m < NOW)) return toast('Tiden har passerat. Välj en senare tid.'); openBook({ staffId: c.u.id, date: c.date, start: m }) }}>
                  {shut ? <span className="shut-t">Stängt</span> : <div className="lunch" style={{ top: 240 * PX, height: 60 * PX }}>Lunch</div>}
                  {onDate(s, c.date).filter((a) => a.staffId === c.u.id && a.status !== 'avbokad').map((a) => {
                    const p = a.patientId && patient(s, a.patientId)
                    const can = ['bokad'].includes(a.status)
                    return (
                      <button key={a.id} className={`ev e-${a.status} ${a.len <= 30 ? 'short' : ''}`} style={{ top: (a.start - 480) * PX, height: a.len * PX - 3 }} draggable={can} onClick={() => setOpen(a.id)}
                        onDragStart={(e) => { drag.current = { a, off: e.clientY - e.currentTarget.getBoundingClientRect().top }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', a.id) }}
                        aria-label={`${hm(a.start)}, ${p ? p.name : 'Frånvaro'}, ${STATUS[a.status]}`}><b>{p ? p.name : a.note || 'Frånvaro'}</b><small>{hm(a.start)}{p && ` ${treatment(a.treatmentId).short}`}</small></button>
                    )
                  })}
                  {s.waitlist.filter((w) => w.status === 'erbjuden' && w.offer.staffId === c.u.id && w.offer.date === c.date).map((w) => <a key={w.id} className="ev e-offer short" href="#/admin/vantelista" style={{ top: (w.offer.start - 480) * PX, height: w.offer.len * PX - 3 }}><b>Erbjuden</b><small>{patient(s, w.patientId).name}</small></a>)}
                  {c.date === TODAY && <i className="nowline" style={{ top: (NOW - 480) * PX }} />}
                </div>
              )
            })}
          </div>
        </div>
      )}
      <p className="fine cal-tip">{view === 'manad' ? 'Välj en dag för att se dess bokningar.' : 'Klicka på en tom yta för att boka. Dra ett bokat besök för att flytta det, eller öppna det och välj Flytta.'}</p>
      {open && <Visit id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function Month({ date, staff, pick }) {
  const { s } = useStore()
  const x = parse(date)
  const first = toISO(new Date(x.getFullYear(), x.getMonth(), 1, 12))
  const lastD = toISO(new Date(x.getFullYear(), x.getMonth() + 1, 0, 12))
  const days = []
  for (let d = monday(first); d <= lastD; d = addDays(d, 7)) for (let i = 0; i < 5; i++) days.push(addDays(d, i))
  const ids = staff.map((u) => u.id)
  return (
    <div className="month"><div className="mh">{['Mån', 'Tis', 'Ons', 'Tor', 'Fre'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="mg">{days.map((d) => {
        const n = onDate(s, d).filter((a) => ids.includes(a.staffId) && !['avbokad', 'block'].includes(a.status)).length
        const o = occupancy(s, d, ids)
        const out = d.slice(0, 7) !== first.slice(0, 7)
        return <button key={d} className={`${out ? 'out' : ''} ${d === TODAY ? 'tod' : ''}`} disabled={isClosed(d)} onClick={() => pick(d)}><b>{parse(d).getDate()}</b>{isClosed(d) ? <small>Stängt</small> : <><span className="meter"><i style={{ width: `${o * 100}%` }} /></span><small>{n} besök</small></>}</button>
      })}</div></div>
  )
}
