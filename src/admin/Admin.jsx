import { createContext, useContext, useState } from 'react'
import { LayoutList, CalendarDays, Users, BellRing, Link2, ListChecks, FileHeart, Tags as TagsIcon, Plus, Search, ArrowLeft, ShieldCheck, RotateCcw } from 'lucide-react'
import { Shell } from '../ui/Shell.jsx'
import { Avatar } from '../ui/Photo.jsx'
import { Select, searchPatients } from '../ui/kit.jsx'
import { useStore } from '../lib/store.jsx'
import { go } from '../lib/router.jsx'
import { TODAY, age, fDay, cap } from '../lib/dates.js'
import Today from './Today.jsx'
import Calendar from './Calendar.jsx'
import { NewBooking } from './BookingDialogs.jsx'
import Patients from './Patients.jsx'
import Record from './Record.jsx'
import Waitlist from './Waitlist.jsx'
import Links from './Links.jsx'
import FollowUps from './FollowUps.jsx'
import Sick from './Sick.jsx'
import TagsPage from './TagsPage.jsx'

const Ctx = createContext(null)
export const useClinic = () => useContext(Ctx)

function GlobalSearch() {
  const { s } = useStore()
  const [q, setQ] = useState('')
  const hits = searchPatients(s, q, null, 8)
  const open = (p) => { setQ(''); go(`/admin/patienter/${p.id}`) }
  return (
    <div className="search gsearch"><Search size={17} />
      <input aria-label="Sök patient" placeholder="Sök patient" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) open(hits[0]); if (e.key === 'Escape') setQ('') }} />
      {q && <ul>{hits.map((p) => <li key={p.id}><button onClick={() => open(p)}><b>{p.name}</b><small>{p.id}, {age(p.birth)} år, {s.clinics.find((c) => c.id === p.clinicId)?.name}</small></button></li>)}{!hits.length && <li className="none">Ingen patient matchar.</li>}</ul>}
    </div>
  )
}

export default function Admin({ r }) {
  const { s, reset, toast } = useStore()
  const [clinicId, setClinic] = useState(r.q.m || 'ost')
  const [book, setBook] = useState(null)
  const page = r.parts[1] || ''
  const wl = s.waitlist.filter((w) => w.clinicId === clinicId)
  const nav = [
    ['', 'I dag', LayoutList],
    ['kalender', 'Kalender', CalendarDays],
    ['patienter', 'Patienter', Users],
    ['vantelista', 'Väntelista', BellRing, wl.length],
    ['lankar', 'Bokningslänkar', Link2],
    ['uppfoljning', 'Uppföljning', ListChecks, s.followups.filter((f) => f.clinicId === clinicId && f.status === 'öppen' && f.due <= TODAY).length],
    ['intyg', 'Frånvaro och intyg', FileHeart, s.sick.filter((x) => x.clinicId === clinicId && ['begärd', 'läkare'].includes(x.status)).length],
    ['taggar', 'Taggar', TagsIcon],
  ]
  const View = page === 'patienter' && r.parts[2] ? Record : { kalender: Calendar, patienter: Patients, vantelista: Waitlist, lankar: Links, uppfoljning: FollowUps, intyg: Sick, taggar: TagsPage }[page] || Today
  return (
    <Ctx.Provider value={{ clinicId, setClinic, openBook: (x = {}) => setBook(x) }}>
      <Shell kind="adm" sub="Journalsystem" base="admin" page={page} nav={nav}
        top={<><GlobalSearch /><span className="demo-date">{cap(fDay(TODAY))}, kl. 10:20</span>
          <Select aria-label="Mottagning" value={clinicId} onChange={(e) => setClinic(e.target.value)} options={s.clinics.map((c) => [c.id, c.name])} />
          <button className="btn" aria-label="Ny bokning" onClick={() => setBook({})}><Plus size={18} /><span>Ny bokning</span></button></>}
        foot={<><div className="me"><Avatar name="Elsa Nordlund" id="elsa" /><span><b>Elsa Nordlund</b><small>Verksamhetschef</small></span></div>
          <a href="#/"><ArrowLeft size={16} />Till webbplatsen</a><a href="#/super"><ShieldCheck size={16} />Superadmin</a><button onClick={() => { reset(); toast('Demon är återställd.') }}><RotateCcw size={16} />Återställ demon</button></>}>
        <View r={r} key={r.parts[2] || page} />
      </Shell>
      {book && <NewBooking init={book} onClose={() => setBook(null)} />}
    </Ctx.Provider>
  )
}
