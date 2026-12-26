import { useState } from 'react'
import { ArrowRight, MapPin, Clock, Phone } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { go } from '../lib/router.jsx'
import { firstSlots, user } from '../lib/logic.js'
import { cap, fDay, hm, relDay, TODAY } from '../lib/dates.js'
import { AREAS, TREATMENTS, ROLES, kr, treatment, isClinical } from '../data/clinic.js'
import { Photo } from '../ui/Photo.jsx'
import { Spine } from '../ui/Spine.jsx'
import { Select, Seg } from '../ui/kit.jsx'

export const bookUrl = (q) => `/boka?${new URLSearchParams(Object.entries(q).filter(([, v]) => v !== null && v !== undefined))}`
const day = (iso) => (['i dag', 'i morgon'].includes(relDay(iso)) ? cap(relDay(iso)) : cap(fDay(iso)))

function QuickBook() {
  const { s } = useStore()
  const [clinicId, setC] = useState('ost')
  const [treatmentId, setT] = useState('nybesok')
  const slots = firstSlots(s, { clinicId, treatmentId }, 4)
  return (
    <div className="quick" aria-label="Snabbokning">
      <label><span>Mottagning</span><Select value={clinicId} onChange={(e) => setC(e.target.value)} options={s.clinics.filter((c) => c.active).map((c) => [c.id, `${c.name}, ${c.city}`])} /></label>
      <label><span>Besök</span><Select value={treatmentId} onChange={(e) => setT(e.target.value)} options={TREATMENTS.map((t) => [t.id, `${t.short}, ${t.min} min`])} /></label>
      <div className="quick-slots"><span>Närmaste lediga tider</span>
        <div>{slots.map((x) => (
          <a key={x.date + x.start} href={`#${bookUrl({ m: clinicId, b: treatmentId, p: x.staffId, d: x.date, t: x.start })}`}><small>{day(x.date)}</small><b>{hm(x.start)}</b></a>
        ))}{!slots.length && <p>Inga tider de närmaste veckorna. <a href={`#${bookUrl({ m: clinicId, b: treatmentId })}`}>Ställ dig på väntelistan</a></p>}</div>
      </div>
    </div>
  )
}

function Where() {
  const { s } = useStore()
  const [id, setId] = useState('landrygg')
  const a = AREAS.find((x) => x.id === id)
  const t = treatment(a.treatment)
  const slot = firstSlots(s, { clinicId: 'ost', treatmentId: t.id }, 1)[0]
  return (
    <section className="where"><div className="wrap">
      <div className="where-head"><h2>Var gör det ont?</h2><p>Välj en del av ryggen, så ser du hur vi brukar arbeta och vilket besök som passar.</p></div>
      <div className="where-spine">
        <Spine active={a.segs} onRegion={(x) => setId(AREAS.find((y) => y.segs === x).id)} />
        <div className="regions" role="group" aria-label="Del av ryggen">
          {AREAS.map((x) => <button key={x.id} className={`rg-${x.segs}`} aria-pressed={x.id === id} onClick={() => setId(x.id)}><b>{x.name}</b><small>{x.range}</small></button>)}
        </div>
      </div>
      <div className="where-info" aria-live="polite">
        <h3>{a.name}</h3>
        <dl><dt>Så kan det kännas</dt><dd>{a.feel}</dd><dt>Så arbetar vi</dt><dd>{a.we}</dd></dl>
        <div className="where-book"><div><b>{t.name}</b><span>{t.min} minuter, {kr(t.price)}</span>{slot && <span>Nästa tid på Östermalm: {relDay(slot.date)} {hm(slot.start)}</span>}</div>
          <a className="btn sage" href={`#${bookUrl({ b: t.id, o: a.id })}`}>Boka {t.short.toLowerCase()} <ArrowRight size={17} /></a></div>
        <p className="fine">Ring 112 eller sök akutvård vid plötslig svaghet i benen, domning i underlivet eller om du inte kan kissa.</p>
      </div>
    </div></section>
  )
}

const FIRST = [
  [15, 'Samtal', 'Vi går igenom besvären, din vardag och vad du vill kunna göra igen.'],
  [15, 'Undersökning', 'Rörlighet, styrka och nerver. Du får veta vad vi hittar medan vi arbetar.'],
  [20, 'Behandling', 'Vi börjar samma dag om det är lämpligt, med den teknik du är bekväm med.'],
  [10, 'Plan', 'Övningar, antal besök och kostnad. Planen ligger sedan i Mina sidor.'],
]
const FAQ = [
  ['Behöver jag remiss?', 'Nej. Du bokar själv, och får oftast tid inom några dagar.'],
  ['Måste det knaka?', 'Nej, trots namnet. Det finns flera mjuka tekniker, och du bestämmer. Säg till vid bokningen eller i rummet, så noterar vi det i journalen.'],
  ['Kan jag få sjukskrivning eller intyg?', 'Du kan be om intyg i Mina sidor. Din behandlare förbereder underlaget, och en av våra läkare bedömer och signerar. Läkarintyg behövs normalt från den åttonde sjukdagen.'],
  ['Hur fungerar väntelistan?', 'Du anger vilka dagar och tider som passar. När någon avbokar får den som står på tur ett sms och kan tacka ja direkt.'],
  ['Hur avbokar jag?', 'I Mina sidor eller via länken i din bekräftelse, senast 24 timmar före besöket. Därefter debiteras halva priset.'],
  ['Gäller högkostnadsskydd?', 'Nej, vi är en helt privat mottagning. Många privata sjukvårdsförsäkringar ersätter besöken. Du får alltid ett specificerat kvitto.'],
]

export default function Home() {
  const { s } = useStore()
  const [tc, setTc] = useState('ost')
  const team = s.users.filter((u) => u.clinicId === tc && isClinical(u) && u.active)
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>Lägg ryggen i&nbsp;lugna händer.</h1>
          <p>Privat kiropraktik med tid för dig. Första besöket är en hel timme, med samma legitimerade behandlare från början till slut.</p>
          <div className="row"><a className="btn lg" href="#/boka">Boka tid</a><a className="btn lg ghost" href="#/behandlingar">Se behandlingar</a></div>
        </div>
        <Photo name="hero" alt="Behandling i dagsljus, händer mot rygg" eager />
        <div className="hero-quick"><QuickBook /></div>
      </section>

      <Where />

      <section className="band"><div className="wrap">
        <div className="sec-head"><h2>Behandlingar</h2><a href="#/behandlingar">Läs mer och se priser <ArrowRight size={16} /></a></div>
        <ul className="tlist">{TREATMENTS.map((t) => (
          <li key={t.id}><h3>{t.name}</h3><p>{t.text}</p><span className="tl-min">{t.min} min</span><span className="tl-price">{kr(t.price)}</span><a className="btn ghost sm" href={`#${bookUrl({ b: t.id })}`} aria-label={`Boka ${t.name}`}>Boka</a></li>
        ))}</ul>
      </div></section>

      <section className="first"><Photo name="forsta-besoket" alt="Samtal mellan kiropraktor och patient" />
        <div className="first-in"><h2>Så använder vi din första timme</h2>
          <div className="hour" aria-hidden="true">{FIRST.map(([m, t]) => <i key={t} style={{ flexGrow: m }}><span>{m} min</span></i>)}</div>
          <ol>{FIRST.map(([m, t, x]) => <li key={t}><h3>{t}<small>{m} min</small></h3><p>{x}</p></li>)}</ol>
        </div>
      </section>

      <section className="band"><div className="wrap">
        <div className="sec-head"><h2>Fyra mottagningar</h2><a href="#/mottagningar">Alla mottagningar <ArrowRight size={16} /></a></div>
        <div className="clinics">{s.clinics.filter((c) => c.active).slice(0, 4).map((c) => {
          const x = firstSlots(s, { clinicId: c.id, treatmentId: 'nybesok' }, 1)[0]
          return (
            <a className="clinic" key={c.id} href={`#/mottagningar/${c.id}`}><Photo name={`mottagning-${c.id}`} alt={`Entré, ${c.name}`} />
              <h3>{c.name}</h3><p><MapPin size={15} />{c.address}, {c.city}</p><p><Phone size={15} />{c.phone}</p>{x && <p><Clock size={15} />Nybesök {relDay(x.date)} {hm(x.start)}</p>}</a>
          )
        })}</div>
      </div></section>

      <section className="band team" id="team"><div className="wrap">
        <div className="sec-head"><h2>Du väljer din behandlare</h2><Seg label="Mottagning" value={tc} onChange={setTc} options={s.clinics.filter((c) => c.active).map((c) => [c.id, c.name])} /></div>
        <div className="people">{team.map((u) => {
          const t = TREATMENTS.find((x) => x.role === u.role)
          return (
            <article key={u.id}><Photo name={`team-${u.id}`} alt={`Porträtt, ${u.name}`} /><h3>{u.name}</h3><span>{ROLES[u.role]}</span><p>{u.bio}</p>
              <a href={`#${bookUrl({ m: u.clinicId, b: t.id, p: u.id })}`}>Boka hos {u.name.split(' ')[0]} <ArrowRight size={15} /></a></article>
          )
        })}</div>
      </div></section>

      <section className="band faq" id="fragor"><div className="wrap"><h2>Frågor och svar</h2>
        <div>{FAQ.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>
    </>
  )
}
