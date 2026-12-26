import { useMemo, useState } from 'react'
import { Search, Plus } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { go } from '../lib/router.jsx'
import { allTags, ofPatient, user } from '../lib/logic.js'
import { TODAY, age, fDay, fDate, hm, NOW } from '../lib/dates.js'
import { area } from '../data/clinic.js'
import { Head } from '../ui/Shell.jsx'
import { Avatar } from '../ui/Photo.jsx'
import { Select, Table, Tags } from '../ui/kit.jsx'

const PER = 20
export default function Patients({ r }) {
  const { s } = useStore()
  const { clinicId, openBook } = useClinic()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState(r.q.tagg || '')
  const [who, setWho] = useState('')
  const [page, setPage] = useState(0)
  const base = useMemo(() => s.patients.filter((p) => p.clinicId === clinicId), [s.patients, clinicId])
  const counts = useMemo(() => {
    const m = {}
    for (const p of base) for (const t of allTags(s, p)) m[t.id] = (m[t.id] || 0) + 1
    return m
  }, [s, base])
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase()
    return base.filter((p) => (!n || p.name.toLowerCase().includes(n) || p.id.toLowerCase().includes(n)) && (!who || p.staffId === who) && (!tag || allTags(s, p).some((t) => t.id === tag)))
  }, [s, base, q, tag, who])
  const nextOf = (p) => ofPatient(s, p.id).find((a) => a.status === 'bokad' && (a.date > TODAY || (a.date === TODAY && a.start >= NOW)))
  const lastOf = (p) => ofPatient(s, p.id).filter((a) => a.status === 'klar').at(-1)
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const pg = Math.min(page, pages - 1)
  const staff = s.users.filter((u) => u.clinicId === clinicId && ['kiropraktor', 'naprapat'].includes(u.role))
  return (
    <>
      <Head title="Patienter" text={`${rows.length.toLocaleString('sv-SE')} av ${base.length.toLocaleString('sv-SE')} på mottagningen.`}><button className="btn ghost" onClick={() => openBook({})}><Plus size={17} />Ny patient och bokning</button></Head>
      <div className="filters"><div className="search"><Search size={17} /><input aria-label="Filtrera på namn eller nummer" placeholder="Namn eller patientnummer" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} /></div>
        <Select aria-label="Ansvarig behandlare" value={who} onChange={(e) => { setWho(e.target.value); setPage(0) }} options={[['', 'Alla behandlare'], ...staff.map((u) => [u.id, u.name])]} /></div>
      <div className="tagfilter" role="group" aria-label="Filtrera på tagg">{s.tags.map((t) => <button key={t.id} aria-pressed={tag === t.id} className={`tag t-${t.tone}`} onClick={() => { setTag(tag === t.id ? '' : t.id); setPage(0) }}>{t.name} <b>{counts[t.id] || 0}</b></button>)}{tag && <button className="linkish" onClick={() => setTag('')}>Rensa</button>}</div>
      <section className="card flush"><Table label="Patienter" rows={rows.slice(pg * PER, pg * PER + PER)} onRow={(p) => go(`/admin/patienter/${p.id}`)} empty="Ingen patient matchar filtren. Rensa ett filter för att se fler." cols={[
        { h: 'Patient', main: true, r: (p) => <a className="pcell" href={`#/admin/patienter/${p.id}`}><Avatar name={p.name} /><span><b>{p.name}</b><small>{p.id}, {age(p.birth)} år</small></span></a> },
        { h: 'Besvär', r: (p) => area(p.area).name },
        { h: 'Taggar', r: (p) => <Tags p={p} max={2} /> },
        { h: 'Senaste besök', r: (p) => { const a = lastOf(p); return a ? fDate(a.date) : 'Över 12 veckor sedan' } },
        { h: 'Nästa besök', r: (p) => { const a = nextOf(p); return a ? `${fDay(a.date)}, ${hm(a.start)}` : <span className="mute">Inget bokat</span> } },
        { h: 'Ansvarig', r: (p) => user(s, p.staffId)?.name },
      ]} /></section>
      <div className="pager"><button className="btn ghost sm" disabled={pg === 0} onClick={() => setPage(pg - 1)}>Föregående</button><span>Sida {pg + 1} av {pages}</span><button className="btn ghost sm" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)}>Nästa</button></div>
    </>
  )
}
