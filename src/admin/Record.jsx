import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarPlus, FileHeart, Link2, PenLine, Plus, Lock, TriangleAlert } from 'lucide-react'
import { useStore, uid } from '../lib/store.jsx'
import { useClinic } from './Admin.jsx'
import { autoTags, notesOf, ofPatient, patient, user, sickNow, sickEnd, SICK_STATUS } from '../lib/logic.js'
import { NOW, TODAY, addDays, age, cap, fDate, fDay, fShort, hm, relDay } from '../lib/dates.js'
import { AREAS, ME, area, seg, treatment } from '../data/clinic.js'
import { TEMPLATES } from '../data/notes.js'
import { Avatar } from '../ui/Photo.jsx'
import { Spine } from '../ui/Spine.jsx'
import { PainChart } from '../ui/PainChart.jsx'
import { Certificate } from '../ui/Certificate.jsx'
import { Dialog, Field, Select, Status, Table, Tag, copy } from '../ui/kit.jsx'
import { SickDialog } from './Sick.jsx'
import { FollowDialog } from './FollowUps.jsx'
import { Visit } from './BookingDialogs.jsx'

const SOAP = [['s', 'Anamnes'], ['o', 'Status'], ['a', 'Bedömning'], ['p', 'Åtgärd och plan']]

function Editor({ p, apptId, draft, onClose }) {
  const { act, toast } = useStore()
  const [tpl, setTpl] = useState('aterbesok')
  const init = draft || { ...TEMPLATES.aterbesok }
  const [f, setF] = useState({ s: init.s, o: init.o, a: init.a, p: init.p, segs: draft?.segs || area(p.area).focus, pain: draft?.pain ?? 4 })
  const [id] = useState(draft?.id || apptId || uid('N'))
  const save = (signed) => {
    const u = act('note', { note: { id, apptId, patientId: p.id, staffId: ME, date: draft?.date || TODAY, ...f, signed } })
    toast(signed ? 'Anteckningen är signerad och låst.' : 'Utkastet är sparat.', u)
    onClose()
  }
  const seg1 = (x) => setF({ ...f, segs: f.segs.includes(x) ? f.segs.filter((y) => y !== x) : [...f.segs, x] })
  return (
    <section className="card editor"><div className="split"><h2>Ny anteckning</h2><Select aria-label="Mall" value={tpl} onChange={(e) => { const t = TEMPLATES[e.target.value]; setTpl(e.target.value); setF({ ...f, s: t.s, o: t.o, a: t.a, p: t.p }) }} options={Object.entries(TEMPLATES).map(([k, t]) => [k, `Mall: ${t.name}`])} /></div>
      <div className="ed"><div className="ed-spine"><Spine marked={f.segs} onLevel={seg1} label="Markera behandlade nivåer" /><p>{f.segs.length ? f.segs.map(seg).join(', ') : 'Klicka på en kota för att markera den.'}</p></div>
        <div>{SOAP.map(([k, t]) => <Field key={k} label={t}><textarea rows={k === 'a' ? 2 : 3} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
          <Field label={`Smärta enligt patienten: ${f.pain} av 10`}><input type="range" min="0" max="10" value={f.pain} onChange={(e) => setF({ ...f, pain: +e.target.value })} /></Field>
          <div className="row"><button className="btn" onClick={() => save(true)}><Lock size={16} />Signera</button><button className="btn ghost" onClick={() => save(false)}>Spara utkast</button><button className="btn quiet" onClick={onClose}>Avbryt</button></div></div></div>
    </section>
  )
}

export default function Record({ r }) {
  const { s, act, toast } = useStore()
  const { openBook } = useClinic()
  const p = patient(s, r.parts[2])
  const [tab, setTab] = useState('journal')
  const [edit, setEdit] = useState(r.q.ny ? { apptId: r.q.ny } : null)
  const [dlg, setDlg] = useState(null)
  const [hov, setHov] = useState(null)
  useEffect(() => { if (p) act('openRecord', { id: p.id }) }, [])
  if (!p) return <><h1>Patienten finns inte</h1><p>Numret {r.parts[2]} hittades inte.</p><a className="btn" href="#/admin/patienter">Till patientlistan</a></>
  const notes = notesOf(s, p.id)
  const visits = [...ofPatient(s, p.id)].sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start)
  const next = visits.filter((a) => a.status === 'bokad' && (a.date > TODAY || (a.date === TODAY && a.start > NOW))).at(-1)
  const sick = s.sick.filter((x) => x.patientId === p.id)
  const fus = s.followups.filter((f) => f.patientId === p.id)
  const auto = autoTags(s, p)
  const cur = sick.find((x) => x.status === 'signerad' && sickNow(x))
  const manual = s.tags.filter((t) => !t.rule)
  const tabs = [['journal', 'Journal', notes.length], ['besok', 'Besök', visits.length], ['intyg', 'Intyg', sick.length], ['uppf', 'Uppföljning', fus.filter((f) => f.status === 'öppen').length]]
  const link = async () => {
    const id = uid('L')
    const slug = `${p.first.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}-${id.slice(-4)}`
    act('linkAdd', { item: { id, slug, name: `Återbesök hos ${user(s, p.staffId).name.split(' ')[0]}`, clinicId: p.clinicId, treatmentId: user(s, p.staffId).role === 'naprapat' ? 'naprapati' : 'aterbesok', staffId: p.staffId, days: [1, 2, 3, 4, 5], part: 'any', expires: addDays(TODAY, 14), max: 1, opens: 0, uses: 0, tagIds: [], active: true, patientId: p.id } })
    const ok = await copy(`${location.href.split('#')[0]}#/l/${slug}`)
    toast(ok ? 'Personlig bokningslänk kopierad. Den gäller i 14 dagar och för ett besök.' : 'Länken är skapad och finns under Bokningslänkar.')
  }
  return (
    <>
      <a className="back" href="#/admin/patienter"><ArrowLeft size={16} />Patienter</a>
      <header className="rec-head"><Avatar name={p.name} size={64} /><div><h1>{p.name}</h1><p>{p.id}, född {p.birth} ({age(p.birth)} år), {p.phone}</p>
        <div className="tags">{auto.map((id) => <Tag key={id} tag={s.tags.find((t) => t.id === id)} />)}{p.tags.map((id) => { const t = s.tags.find((x) => x.id === id); return t && <Tag key={id} tag={t} onRemove={() => { const u = act('tagToggle', { id: p.id, tagId: id }); toast(`Taggen ${t.name} är borttagen.`, u) }} /> })}
          <select className="addtag" aria-label="Lägg till tagg" value="" onChange={(e) => act('tagToggle', { id: p.id, tagId: e.target.value })}><option value="">Lägg till tagg</option>{manual.filter((t) => !p.tags.includes(t.id)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div></div>
        <div className="row"><button className="btn" onClick={() => { setTab('journal'); setEdit({}) }}><PenLine size={17} />Ny anteckning</button><button className="btn ghost" onClick={() => openBook({ patientId: p.id })}><CalendarPlus size={17} />Boka</button><button className="btn ghost" onClick={link}><Link2 size={17} />Kopiera bokningslänk</button></div></header>
      {p.tags.includes('ejmanip') && <p className="alert"><TriangleAlert size={18} />Patienten vill inte ha, eller ska inte ha, manipulation. Använd mjuka tekniker.</p>}
      <div className="rec">
        <div>
          <div className="tabs" role="tablist">{tabs.map(([k, t, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}<em>{n}</em></button>)}</div>
          {tab === 'journal' && <>{edit && <Editor key={edit.id || edit.apptId || 'ny'} p={p} apptId={edit.apptId} draft={edit.id ? edit : s.notes[edit.apptId]} onClose={() => setEdit(null)} />}
            {!notes.length && !edit && <p className="empty">Inga anteckningar de senaste tolv veckorna.</p>}
            <ol className="notes">{notes.map((n) => <li key={n.id} onMouseEnter={() => setHov(n.segs)} onMouseLeave={() => setHov(null)}><header><b>{cap(fDay(n.date))}</b><span>{user(s, n.staffId)?.name}</span>{n.signed ? <span className="signed"><Lock size={13} />Signerad</span> : <button className="btn sage sm" onClick={() => setEdit(n)}>Fortsätt på utkastet</button>}</header>
              <dl>{SOAP.map(([k, t]) => n[k] && <div key={k}><dt>{t}</dt><dd>{n[k]}</dd></div>)}</dl><p className="lv">Nivå {n.segs.map(seg).join(', ') || 'ej angiven'}. Smärta {n.pain} av 10.</p></li>)}</ol></>}
          {tab === 'besok' && <section className="card flush"><Table rows={visits} onRow={(a) => setDlg({ k: 'visit', id: a.id })} empty="Inga besök de senaste tolv veckorna." cols={[{ h: 'Tid', main: true, r: (a) => <button className="linkish" onClick={() => setDlg({ k: 'visit', id: a.id })}><b>{cap(fDay(a.date))}, {hm(a.start)}</b></button> }, { h: 'Besök', r: (a) => treatment(a.treatmentId).short }, { h: 'Behandlare', r: (a) => user(s, a.staffId).name }, { h: 'Status', r: (a) => <Status s={a.status} /> }, { h: 'Intyg', r: (a) => a.status === 'klar' ? <button className="linkish" onClick={() => setDlg({ k: 'att', a })}>Närvarointyg</button> : '' }]} /></section>}
          {tab === 'intyg' && <section className="card"><div className="split"><h2>Sjukskrivningar</h2><button className="btn ghost sm" onClick={() => setDlg({ k: 'sick' })}><Plus size={15} />Ny sjukskrivning</button></div>
            {sick.length ? <ul className="rows">{sick.map((x) => <li key={x.id}><div><b>{fShort(x.periods[0].from)} till {fDate(sickEnd(x))}</b><small>{x.dx} ({x.icd}), {x.periods.map((q) => `${q.degree} %`).join(', sedan ')}</small></div><span className={`pill k-${x.status}`}>{SICK_STATUS[x.status]}</span>{x.status === 'signerad' ? <button className="btn ghost sm" onClick={() => setDlg({ k: 'cert', x })}>Visa intyg</button> : <a className="btn ghost sm" href="#/admin/intyg">Hantera</a>}</li>)}</ul> : <p className="empty">Ingen sjukskrivning registrerad.</p>}</section>}
          {tab === 'uppf' && <section className="card"><div className="split"><h2>Uppföljningar</h2><button className="btn ghost sm" onClick={() => setDlg({ k: 'fu' })}><Plus size={15} />Ny uppföljning</button></div>
            {fus.length ? <ul className="rows">{fus.map((f) => <li key={f.id}><div><b>{f.type}</b><small>{cap(relDay(f.due))}. {f.note}</small></div>{f.status === 'öppen' ? <button className="btn ghost sm" onClick={() => { const u = act('fuPatch', { id: f.id, patch: { status: 'klar' } }); toast('Uppföljningen är klar.', u) }}>Klar</button> : <span className="pill k-signerad">Klar</span>}</li>)}</ul> : <p className="empty">Ingen uppföljning planerad.</p>}</section>}
        </div>
        <aside className="rec-side">
          <section className="card spine-card"><h2>{area(p.area).name}</h2><Spine marked={hov || notes[0]?.segs || []} label="Senast behandlade nivåer" /><p>{(hov || notes[0]?.segs || []).map(seg).join(', ') || 'Ingen nivå markerad'}</p></section>
          <section className="card"><PainChart notes={notes} extra={s.symptoms[p.id]} />{s.symptoms[p.id] !== undefined && <p className="fine">Dagens värde kommer från Mina sidor.</p>}</section>
          <section className="card"><dl className="facts"><dt>Nästa besök</dt><dd>{next ? `${cap(fDay(next.date))}, ${hm(next.start)}` : 'Inget bokat'}</dd><dt>Sjukskriven</dt><dd>{cur ? `${sickNow(cur).degree} procent till ${fShort(sickNow(cur).to)}` : 'Nej'}</dd><dt>Ansvarig</dt><dd>{user(s, p.staffId)?.name}</dd><dt>E-post</dt><dd>{p.email ? <>{p.email.split('@')[0]}<wbr />@{p.email.split('@')[1]}</> : 'Saknas'}</dd><dt>Mina sidor</dt><dd>{p.portal ? 'Aktivt konto' : 'Inget konto'}</dd></dl></section>
        </aside>
      </div>
      {dlg?.k === 'visit' && <Visit id={dlg.id} onClose={() => setDlg(null)} />}
      {dlg?.k === 'att' && <Certificate visit={dlg.a} onClose={() => setDlg(null)} />}
      {dlg?.k === 'cert' && <Certificate sick={dlg.x} onClose={() => setDlg(null)} />}
      {dlg?.k === 'sick' && <SickDialog patientId={p.id} onClose={() => setDlg(null)} />}
      {dlg?.k === 'fu' && <FollowDialog patientId={p.id} onClose={() => setDlg(null)} />}
    </>
  )
}
