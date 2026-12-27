import { useEffect, useState } from 'react'
import { Menu, X, UserRound, ClipboardList, ShieldCheck, ArrowRight } from 'lucide-react'
import { Logo } from '../ui/Spine.jsx'
import { useStore } from '../lib/store.jsx'
import Home from './Home.jsx'
import Booking from './Booking.jsx'
import Treatments from './Treatments.jsx'
import Clinics from './Clinics.jsx'
import Portal from './Portal.jsx'

const NAV = [['behandlingar', 'Behandlingar och priser'], ['mottagningar', 'Mottagningar'], ['team', 'Behandlare'], ['fragor', 'Frågor och svar']]

export default function Site({ r }) {
  const { s } = useStore()
  const [open, setOpen] = useState(false)
  const page = r.parts[0] || ''
  useEffect(() => {
    setOpen(false)
    if (['team', 'fragor'].includes(page)) requestAnimationFrame(() => document.getElementById(page)?.scrollIntoView())
  }, [r.path])
  const View = { boka: Booking, l: Booking, behandlingar: Treatments, mottagningar: Clinics, 'mina-sidor': Portal }[page] || Home
  return (
    <div className="site">
      <a className="skip" href="#innehall" onClick={(e) => { e.preventDefault(); document.getElementById('innehall').focus() }}>Hoppa till innehållet</a>
      <div className="util"><div className="wrap">
        <span className="util-note">Fiktiv mottagning, designmockup</span>
        <nav aria-label="Inloggning">
          <a href="#/mina-sidor"><UserRound size={15} />Mina sidor</a>
          <a href="#/admin"><ClipboardList size={15} />Journalsystem</a>
          <a href="#/super"><ShieldCheck size={15} />Superadmin</a>
        </nav>
      </div></div>
      <header className="head"><div className="wrap">
        <a href="#/" aria-label="Knak & Knäck, till startsidan"><Logo /></a>
        <nav className={open ? 'open' : ''} aria-label="Huvudmeny">{NAV.map(([p, t]) => <a key={p} href={`#/${p}`} aria-current={page === p ? 'page' : undefined} onClick={() => { setOpen(false); document.getElementById(p)?.scrollIntoView() }}>{t}</a>)}</nav>
        <a className="btn" href="#/boka">Boka tid</a>
        <button className="icon-btn burger" aria-expanded={open} aria-label={open ? 'Stäng menyn' : 'Öppna menyn'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div></header>
      <main id="innehall" tabIndex={-1}><View r={r} key={page === 'team' || page === 'fragor' || !page ? 'home' : r.path} /></main>
      <footer className="foot"><div className="wrap">
        <div className="foot-top">
          <div><Logo /><p>Privat kiropraktik, naprapati och rehab. Legitimerade behandlare på fyra mottagningar.</p><a className="btn sage" href="#/boka">Boka tid <ArrowRight size={17} /></a></div>
          <div><h3>Mottagningar</h3><ul>{s.clinics.map((c) => <li key={c.id}><a href={`#/mottagningar/${c.id}`}>{c.name}, {c.city}</a></li>)}</ul></div>
          <div><h3>För patienter</h3><ul><li><a href="#/behandlingar">Behandlingar och priser</a></li><li><a href="#/mina-sidor">Mina sidor</a></li><li><a href="#/fragor">Avbokning och frågor</a></li></ul></div>
          <div><h3>För personal</h3><ul><li><a href="#/admin">Journalsystem</a></li><li><a href="#/super">Superadmin</a></li></ul></div>
        </div>
        <div className="foot-note">
          <p>Fiktiv designmockup. Företaget, kontaktuppgifterna och projekten är påhittade.<br />Vid akut fara, ring 112. För sjukvårdsrådgivning, ring 1177.</p>
          <p>Kod och Design <a href="https://kodochdesign.se">Josefine Eriksson</a></p>
        </div>
      </div></footer>
    </div>
  )
}
