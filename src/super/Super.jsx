import { useMemo, useState } from 'react'
import { LayoutDashboard, Building2, Users, KeyRound, ScrollText, Activity, ArrowLeft, ClipboardList, RotateCcw, Plus, Check, Minus, ShieldAlert, Search } from 'lucide-react'
import { Shell, Head } from '../ui/Shell.jsx'
import { Avatar } from '../ui/Photo.jsx'
import { Bars, Dialog, Field, Meter, Select, Switch, Table, Seg } from '../ui/kit.jsx'
import { useStore, uid } from '../lib/store.jsx'
import { go } from '../lib/router.jsx'
import { TODAY, addDays, cap, fDate, fDay, fShort, isClosed, monday, weekNo } from '../lib/dates.js'
import { live, occupancy } from '../lib/logic.js'
import { ROLES, isClinical } from '../data/clinic.js'

const nf = (n) => n.toLocaleString('sv-SE')
const count = (s, cid) => {
  const u = s.users.filter((x) => (cid ? x.clinicId === cid : true) && x.active)
  const p = cid ? s.patients.filter((x) => x.clinicId === cid) : s.patients
  return { staff: u.length, doctors: u.filter((x) => x.role === 'lakare').length, clin: u.filter((x) => isClinical(x) && x.role !== 'lakare').length, patients: p.length, portal: p.filter((x) => x.portal).length, clinIds: u.filter(isClinical).map((x) => x.id) }
}
const weekOcc = (s, ids) => {
  const d = [0, 1, 2, 3, 4].map((i) => addDays(monday(TODAY), i)).filter((x) => !isClosed(x))
  return d.length ? d.reduce((a, x) => a + occupancy(s, x, ids), 0) / d.length : 0
}

export default function Super({ r }) {
  const { reset, toast } = useStore()
  const page = r.parts[1] || ''
  const nav = [['', 'Översikt', LayoutDashboard], ['mottagningar', 'Mottagningar', Building2, 0, 'Kliniker'], ['anvandare', 'Användare', Users], ['logg', 'Åtkomstlogg', ScrollText, 0, 'Logg'], ['roller', 'Roller', KeyRound], ['drift', 'Drift och funktioner', Activity]]
  const View = { mottagningar: Clinics, anvandare: People, roller: Roles, logg: Log, drift: Ops }[page] || Overview
  return (
    <Shell kind="sup" sub="Superadmin" base="super" page={page} nav={nav}
      top={<><p className="sup-note"><ShieldAlert size={17} />Här visas antal och konton, aldrig journalinnehåll.</p><span className="demo-date">{cap(fDay(TODAY))}</span></>}
      foot={<><div className="me"><Avatar name="Karin Sjöholm" /><span><b>Karin Sjöholm</b><small>Superadmin</small></span></div><a href="#/"><ArrowLeft size={16} />Till webbplatsen</a><a href="#/admin"><ClipboardList size={16} />Journalsystem</a><button onClick={() => { reset(); toast('Demon är återställd.') }}><RotateCcw size={16} />Återställ demon</button></>}>
      <View key={page} />
    </Shell>
  )
}

function Overview() {
  const { s } = useStore()
  const [cid, setCid] = useState('')
  const c = count(s, cid)
  const weeks = useMemo(() => Array.from({ length: 11 }, (_, i) => {
    const m = addDays(monday(TODAY), (i - 11) * 7)
    const e = addDays(m, 6)
    return { k: `v. ${weekNo(m)}`, t: `Vecka ${weekNo(m)}, ${fShort(m)} till ${fShort(e)}`, v: s.appts.filter((a) => a.status === 'klar' && a.date >= m && a.date <= e && (!cid || a.clinicId === cid)).length }
  }), [s.appts, cid])
  const month = addDays(TODAY, -30)
  const newP = s.patients.filter((p) => p.created >= month && (!cid || p.clinicId === cid)).length
  const noMfa = s.users.filter((u) => u.active && !u.mfa)
  const per = s.clinics.map((x) => ({ x, n: s.patients.filter((p) => p.clinicId === x.id).length })).sort((a, b) => b.n - a.n)
  const max = Math.max(...per.map((p) => p.n), 1)
  return (
    <>
      <Head title="Översikt" text={`${s.clinics.filter((x) => x.active).length} aktiva mottagningar i kedjan.`}><Select aria-label="Mottagning" value={cid} onChange={(e) => setCid(e.target.value)} options={[['', 'Hela kedjan'], ...s.clinics.map((x) => [x.id, x.name])]} /></Head>
      <section className="figures"><div className="fig-main"><b>{nf(c.patients)}</b><span>patienter i journalsystemet</span><small>{nf(newP)} nya de senaste 30 dagarna</small></div>
        <dl><div><dt>Användare totalt</dt><dd>{nf(c.staff + c.portal)}</dd></div><div><dt>Patienter med konto</dt><dd>{nf(c.portal)}</dd></div><div><dt>Personal</dt><dd>{c.staff}</dd></div><div><dt>Läkare</dt><dd>{c.doctors}</dd></div><div><dt>Övriga behandlare</dt><dd>{c.clin}</dd></div></dl></section>
      <div className="sup-grid">
        <section className="card"><h2>Genomförda besök per vecka</h2><Bars data={weeks} unit="besök" label="Genomförda besök per vecka" hl={10} height={230} /></section>
        <section className="card"><h2>Patienter per mottagning</h2><ul className="hbars">{per.map(({ x, n }) => <li key={x.id} className={cid && cid !== x.id ? 'dim' : ''}><span>{x.name}</span><i><u style={{ width: `${(n / max) * 100}%` }} /></i><b>{nf(n)}</b></li>)}</ul>
          <h2 className="mt">Behöver din uppmärksamhet</h2><ul className="rows">{noMfa.length > 0 && <li><div><b>{noMfa.length} konton saknar tvåstegsinloggning</b><small>{noMfa.map((u) => u.name).join(', ')}</small></div><button className="btn ghost sm" onClick={() => go('/super/anvandare')}>Visa</button></li>}{s.clinics.filter((x) => !s.users.some((u) => u.clinicId === x.id && u.active && isClinical(u))).map((x) => <li key={x.id}><div><b>{x.name} har inga behandlare</b><small>Bjud in personal för att öppna bokningen.</small></div><button className="btn ghost sm" onClick={() => go('/super/anvandare')}>Bjud in</button></li>)}</ul></section>
      </div>
      <section className="card"><div className="split"><h2>Senaste händelserna</h2><a href="#/super/logg">Hela loggen</a></div><LogList items={s.log.filter((l) => !cid || l.clinicId === cid).slice(0, 6)} /></section>
    </>
  )
}

function Clinics() {
  const { s, act, toast } = useStore()
  const [add, setAdd] = useState(false)
  const rows = s.clinics.map((c) => ({ ...c, n: count(s, c.id) }))
  return (
    <>
      <Head title="Mottagningar" text="Bemanning, patienter och beläggning den här veckan."><button className="btn" onClick={() => setAdd(true)}><Plus size={17} />Lägg till mottagning</button></Head>
      <section className="card flush"><Table rows={rows} cols={[
        { h: 'Mottagning', main: true, r: (c) => <span><b>{c.name}</b><small className="blk-s">{c.address}, {c.city}</small></span> },
        { h: 'Patienter', num: true, r: (c) => nf(c.n.patients) }, { h: 'Läkare', num: true, r: (c) => c.n.doctors }, { h: 'Övriga behandlare', num: true, r: (c) => c.n.clin }, { h: 'Personal', num: true, r: (c) => c.n.staff },
        { h: 'Beläggning', r: (c) => { const o = weekOcc(s, c.n.clinIds); return <span className="occ-c"><Meter v={o} label={c.name} />{Math.round(o * 100)} %</span> } },
        { h: 'Öppen för bokning', r: (c) => <Switch on={c.active} label={`${c.name} är öppen för bokning`} onChange={(v) => { const u = act('clinicPatch', { id: c.id, patch: { active: v } }); toast(v ? `${c.name} är öppen för bokning.` : `${c.name} visas inte längre på webbplatsen.`, u) }} /> }]} /></section>
      {add && <AddClinic onClose={() => setAdd(false)} />}
    </>
  )
}
function AddClinic({ onClose }) {
  const { act, toast } = useStore()
  const [f, setF] = useState({ name: '', city: '', address: '', phone: '' })
  const [err, setErr] = useState({})
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    const e = Object.fromEntries(['name', 'city', 'address'].filter((k) => !f[k].trim()).map((k) => [k, 'Fyll i fältet.']))
    setErr(e)
    if (Object.keys(e).length) return
    const u = act('clinicAdd', { item: { id: uid('c'), ...f, phone: f.phone || 'Telefon saknas', since: TODAY, text: 'Ny mottagning i kedjan.', way: 'Vägbeskrivning kommer.', active: false } })
    onClose(); toast(`${f.name} är tillagd. Bjud in behandlare och öppna sedan bokningen.`, u)
  }
  return <Dialog side title="Lägg till mottagning" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>Lägg till</button></>}><Field label="Namn" error={err.name}><input value={f.name} onChange={set('name')} placeholder="Till exempel Vasastan" /></Field><Field label="Stad" error={err.city}><input value={f.city} onChange={set('city')} /></Field><Field label="Adress" error={err.address}><input value={f.address} onChange={set('address')} /></Field><Field label="Telefon"><input type="tel" value={f.phone} onChange={set('phone')} /></Field></Dialog>
}

function People() {
  const { s, act, toast } = useStore()
  const [kind, setKind] = useState('personal')
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [add, setAdd] = useState(false)
  const n = q.trim().toLowerCase()
  const name = (id) => s.clinics.find((c) => c.id === id)?.name || 'Hela kedjan'
  const staff = s.users.filter((u) => (!n || u.name.toLowerCase().includes(n)) && (!role || u.role === role))
  const accounts = s.patients.filter((p) => p.portal)
  const hits = accounts.filter((p) => !n || p.id.toLowerCase().includes(n))
  return (
    <>
      <Head title="Användare" text={`${nf(s.users.filter((u) => u.active).length)} i personalen och ${nf(accounts.length)} patientkonton.`}><button className="btn" onClick={() => setAdd(true)}><Plus size={17} />Bjud in personal</button></Head>
      <div className="filters"><Seg label="Typ av konto" value={kind} onChange={(k) => { setKind(k); setQ('') }} options={[['personal', 'Personal'], ['patient', 'Patientkonton']]} /><div className="search"><Search size={17} /><input aria-label="Sök konto" placeholder={kind === 'personal' ? 'Sök namn' : 'Sök patientnummer'} value={q} onChange={(e) => setQ(e.target.value)} /></div>{kind === 'personal' && <Select aria-label="Roll" value={role} onChange={(e) => setRole(e.target.value)} options={[['', 'Alla roller'], ...Object.entries(ROLES)]} />}</div>
      <section className="card flush">{kind === 'personal' ? <Table rows={staff} empty="Ingen matchar sökningen." cols={[
        { h: 'Namn', main: true, r: (u) => <span className={`pcell ${u.active ? '' : 'dim'}`}><Avatar name={u.name} id={u.id} /><span><b>{u.name}</b><small>{u.invited ? 'Inbjuden, väntar på svar' : u.chief ? 'Verksamhetschef' : u.active ? 'Aktiv' : 'Avstängd'}</small></span></span> },
        { h: 'Roll', r: (u) => u.role === 'superadmin' ? 'Superadmin' : <Select aria-label={`Roll för ${u.name}`} value={u.role} onChange={(e) => { const x = act('userPatch', { id: u.id, patch: { role: e.target.value } }); toast(`${u.name} är nu ${ROLES[e.target.value].toLowerCase()}.`, x) }} options={Object.entries(ROLES).filter(([k]) => k !== 'superadmin')} /> },
        { h: 'Mottagning', r: (u) => name(u.clinicId) },
        { h: 'Tvåstegsinloggning', r: (u) => u.mfa ? 'På' : <button className="btn ghost sm" onClick={() => { const x = act('userPatch', { id: u.id, patch: { mfa: true } }); toast(`${u.name} måste nu logga in i två steg.`, x) }}>Kräv nu</button> },
        { h: 'Åtkomst', r: (u) => <Switch on={u.active} label={`${u.name} har åtkomst`} onChange={(v) => { if (u.id === 'karin') return toast('Du kan inte stänga av ditt eget konto.'); const x = act('userPatch', { id: u.id, patch: { active: v } }); toast(v ? `${u.name} har åtkomst igen.` : `${u.name} är avstängd.`, x) }} /> }]} />
        : <><Table rows={hits.slice(0, 25)} empty="Inget konto har det numret." cols={[{ h: 'Patientnummer', main: true, r: (p) => <b>{p.id}</b> }, { h: 'Mottagning', r: (p) => name(p.clinicId) }, { h: 'Konto skapat', r: (p) => fDate(p.created) }, { h: 'Status', r: () => 'Aktiv' }]} /><p className="fine pad">Visar {Math.min(25, hits.length)} av {nf(hits.length)}. Namn och kontaktuppgifter finns bara i journalsystemet.</p></>}</section>
      {add && <Invite onClose={() => setAdd(false)} />}
    </>
  )
}
function Invite({ onClose }) {
  const { s, act, toast } = useStore()
  const [f, setF] = useState({ name: '', email: '', role: 'kiropraktor', clinicId: 'ost' })
  const [err, setErr] = useState({})
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    const e = {}
    if (f.name.trim().split(/\s+/).length < 2) e.name = 'Skriv för- och efternamn.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Skriv en giltig e-postadress.'
    setErr(e)
    if (Object.keys(e).length) return
    const u = act('userAdd', { item: { id: uid('u'), name: f.name.trim(), role: f.role, clinicId: f.role === 'superadmin' ? null : f.clinicId, bio: 'Ny i teamet.', active: true, mfa: true, invited: true } })
    onClose(); toast(`Inbjudan till ${f.name.trim()} är skapad. Inget mejl skickas i demon.`, u)
  }
  return <Dialog side title="Bjud in personal" onClose={onClose} foot={<><button className="btn ghost" onClick={onClose}>Avbryt</button><button className="btn" onClick={save}>Bjud in</button></>}><Field label="För- och efternamn" error={err.name}><input value={f.name} onChange={set('name')} /></Field><Field label="E-post" error={err.email}><input type="email" value={f.email} onChange={set('email')} /></Field><Field label="Roll"><Select value={f.role} onChange={set('role')} options={Object.entries(ROLES)} /></Field>{f.role !== 'superadmin' && <Field label="Mottagning"><Select value={f.clinicId} onChange={set('clinicId')} options={s.clinics.map((c) => [c.id, `${c.name}, ${c.city}`])} /></Field>}</Dialog>
}

const PERM = [
  ['Läsa journal', 1, 1, 0, 0], ['Skriva och signera anteckning', 1, 1, 0, 0], ['Förbereda underlag för sjukskrivning', 1, 1, 0, 0], ['Signera läkarintyg', 0, 1, 0, 0],
  ['Boka, flytta och avboka', 1, 1, 1, 0], ['Hantera väntelista och länkar', 1, 1, 1, 0], ['Se antal patienter och besök', 1, 1, 1, 1], ['Bjuda in och stänga av konton', 0, 0, 0, 1], ['Läsa åtkomstlogg för kedjan', 0, 0, 0, 1], ['Lägga till mottagningar', 0, 0, 0, 1],
]
const yn = (v) => (v ? <span className="yes"><Check size={18} /><span className="sr">Ja</span></span> : <span className="no"><Minus size={18} /><span className="sr">Nej</span></span>)
const Roles = () => (
  <><Head title="Roller" text="Vad varje roll får göra. Behandlare är kiropraktorer, naprapater och fysioterapeuter." /><section className="card flush"><Table rowKey={(r) => r[0]} rows={PERM} cols={[{ h: 'Behörighet', main: true, r: (r) => <b>{r[0]}</b> }, { h: 'Behandlare', r: (r) => yn(r[1]) }, { h: 'Läkare', r: (r) => yn(r[2]) }, { h: 'Reception', r: (r) => yn(r[3]) }, { h: 'Superadmin', r: (r) => yn(r[4]) }]} /></section></>
)

const KIND = { journal: 'Journal', bokning: 'Bokning', intyg: 'Intyg', konto: 'Konto', drift: 'Drift' }
function LogList({ items }) {
  const { s } = useStore()
  if (!items.length) return <p className="empty">Inga händelser med det här urvalet.</p>
  return <ul className="log">{items.map((l) => <li key={l.id}><time>{l.at.slice(0, 10) === TODAY ? 'I dag' : cap(fDay(l.at.slice(0, 10)))} {l.at.slice(11)}</time><span className="pill">{KIND[l.kind]}</span><p><b>{l.by}</b> {l.text.charAt(0).toLowerCase() + l.text.slice(1)}</p><small>{s.clinics.find((c) => c.id === l.clinicId)?.name || 'Hela kedjan'}</small></li>)}</ul>
}
function Log() {
  const { s } = useStore()
  const [k, setK] = useState('')
  const [c, setC] = useState('')
  return <><Head title="Åtkomstlogg" text="Alla som öppnar en journal lämnar spår här. Loggen kan inte ändras." /><div className="filters"><Seg label="Typ" value={k} onChange={setK} options={[['', 'Allt'], ...Object.entries(KIND)]} /><Select aria-label="Mottagning" value={c} onChange={(e) => setC(e.target.value)} options={[['', 'Alla mottagningar'], ...s.clinics.map((x) => [x.id, x.name])]} /></div><section className="card"><LogList items={s.log.filter((l) => (!k || l.kind === k) && (!c || l.clinicId === c)).slice(0, 80)} /></section></>
}

const FLAGS = [['vantelista', 'Väntelista vid bokning'], ['intyg', 'Begära intyg i Mina sidor'], ['minasidor', 'Smärtskattning i Mina sidor']]
const SYS = [['Journal och bokning', '99,98 %'], ['Sms och mejl', '99,91 %'], ['Betalning', '99,95 %'], ['Inloggning', '99,99 %']]
function Ops() {
  const { s, act, toast } = useStore()
  return (
    <><Head title="Drift och funktioner" text="Slå på eller av funktioner för varje mottagning." />
      <section className="card flush"><Table rows={s.clinics} cols={[{ h: 'Mottagning', main: true, r: (c) => <b>{c.name}</b> }, ...FLAGS.map(([k, t]) => ({ h: t, r: (c) => <Switch label={`${t} för ${c.name}`} on={!!s.flags[c.id]?.[k]} onChange={(v) => { const u = act('flag', { clinicId: c.id, key: k, value: v }); toast(`${t} är ${v ? 'på' : 'av'} för ${c.name}.`, u) }} /> }))]} /></section>
      <section className="card"><h2>Status just nu</h2><ul className="sys">{SYS.map(([t, v]) => <li key={t}><Check size={18} /><b>{t}</b><span>Fungerar</span><small>{v} tillgänglighet de senaste 90 dagarna (exempel)</small></li>)}</ul></section></>
  )
}
