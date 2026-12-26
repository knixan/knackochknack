import { ArrowRight, MapPin, Phone, Clock, Footprints } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { firstSlots } from '../lib/logic.js'
import { cap, fDay, hm, relDay, TODAY, weekday } from '../lib/dates.js'
import { ROLES, TREATMENTS, isClinical } from '../data/clinic.js'
import { Photo } from '../ui/Photo.jsx'
import { bookUrl } from './Home.jsx'

export default function Clinics({ r }) {
  const { s } = useStore()
  const c = s.clinics.find((x) => x.id === r.parts[1])
  if (!c) return (
    <><section className="page-head"><div className="wrap"><h1>Mottagningar</h1><p>Samma journal och samma plan på alla mottagningar. Boka där det passar dig bäst.</p></div></section>
      <section className="band"><div className="wrap big-clinics">{s.clinics.filter((x) => x.active).map((x) => (
        <a key={x.id} href={`#/mottagningar/${x.id}`}><Photo name={`mottagning-${x.id}`} alt={`Entré, ${x.name}`} /><div><h2>{x.name}</h2><p>{x.text}</p><p className="addr"><MapPin size={16} />{x.address}, {x.city}</p></div></a>
      ))}</div></section></>
  )
  const team = s.users.filter((u) => u.clinicId === c.id && isClinical(u) && u.active)
  const wd = weekday(TODAY)
  return (
    <>
      <section className="clinic-hero"><div><h1>{c.name}<small>{c.city}</small></h1><p>{c.text}</p><a className="btn lg" href={`#${bookUrl({ m: c.id })}`}>Boka på {c.name}</a></div><Photo name={`mottagning-${c.id}`} alt={`Entré, ${c.name}`} eager /></section>
      <section className="band"><div className="wrap info">
        <div><h2>Hitta hit</h2><p><MapPin size={17} />{c.address}, {c.city}</p><p><Footprints size={17} />{c.way}</p><p><Phone size={17} />{c.phone}</p></div>
        <div><h2>Öppettider</h2><table className="hours"><tbody>{['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag och söndag'].map((d, i) => <tr key={d} className={i + 1 === wd ? 'now' : ''}><th scope="row">{d}</th><td>{i < 5 ? '08.00–17.00' : 'Stängt'}</td></tr>)}</tbody></table><p className="fine">Stängt på helgdagar.</p></div>
        <div><h2>Närmaste tider</h2><ul className="next">{TREATMENTS.map((t) => {
          const x = firstSlots(s, { clinicId: c.id, treatmentId: t.id }, 1)[0]
          return x && <li key={t.id}><a href={`#${bookUrl({ m: c.id, b: t.id, p: x.staffId, d: x.date, t: x.start })}`}><span>{t.short}</span><b>{relDay(x.date).startsWith('om') ? cap(fDay(x.date)) : cap(relDay(x.date))} {hm(x.start)}</b><ArrowRight size={16} /></a></li>
        })}</ul></div>
      </div></section>
      {team.length > 0 && <section className="band team"><div className="wrap"><div className="sec-head"><h2>Behandlare på {c.name}</h2></div>
        <div className="people">{team.map((u) => <article key={u.id}><Photo name={`team-${u.id}`} alt={`Porträtt, ${u.name}`} /><h3>{u.name}</h3><span>{ROLES[u.role]}</span><p>{u.bio}</p><a href={`#${bookUrl({ m: c.id, b: TREATMENTS.find((x) => x.role === u.role).id, p: u.id })}`}>Boka hos {u.name.split(' ')[0]} <ArrowRight size={15} /></a></article>)}</div></div></section>}
    </>
  )
}
