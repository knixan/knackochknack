import { createContext, useContext, useMemo, useState, useCallback, useRef } from 'react'
import { buildSeed } from '../data/seed.js'
import { TODAY, NOW, hm, fShort } from './dates.js'
import { autoOffer, patient, slotKey, user } from './logic.js'

// Tillståndet är demodata plus en lista händelser. Händelserna sparas i webbläsaren
// och spelas upp igen vid omladdning, vilket också gör att allt går att ångra.
const KEY = `knakknack:2:${TODAY}`
const SEED = buildSeed()
const patch = (arr, id, p) => arr.map((x) => (x.id === id ? { ...x, ...(typeof p === 'function' ? p(x) : p) } : x))

const LOG = {
  book: (s, a) => ['bokning', a.appt.status === 'block' ? 'Lade in frånvaro i kalendern' : `Bokade ${a.appt.patientId}, ${fShort(a.appt.date)} kl. ${hm(a.appt.start)}`, a.appt.clinicId],
  status: (s, a) => ['bokning', `Ändrade status på besök ${a.id} till ${a.status}`],
  move: (s, a) => ['bokning', `Flyttade besök ${a.id} till ${fShort(a.date)} kl. ${hm(a.start)}`],
  note: (s, a) => ['journal', `${a.note.signed ? 'Signerade' : 'Sparade utkast till'} anteckning för ${a.note.patientId}`],
  openRecord: (s, a) => ['journal', `Öppnade journal ${a.id}`],
  sickAdd: (s, a) => ['intyg', `Skapade underlag för sjukskrivning, ${a.item.patientId}`],
  sickPatch: (s, a) => ['intyg', `Uppdaterade intyg ${a.id}${a.patch.status ? `: ${a.patch.status}` : ''}`],
  offer: (s, a) => ['bokning', `Erbjöd tid från väntelistan (${a.id})`],
  accept: () => ['bokning', 'Bokade från väntelistan'],
  userAdd: (s, a) => ['konto', `Bjöd in ${a.item.name}`, a.item.clinicId],
  userPatch: (s, a) => ['konto', `Ändrade konto för ${user(s, a.id)?.name}`],
  clinicAdd: (s, a) => ['drift', `Lade till mottagningen ${a.item.name}`, a.item.id],
  clinicPatch: (s, a) => ['drift', `Ändrade mottagning ${s.clinics.find((c) => c.id === a.id)?.name}`, a.id],
  flag: (s, a) => ['drift', `${a.value ? 'Slog på' : 'Stängde av'} ${a.key} för ${s.clinics.find((c) => c.id === a.clinicId)?.name}`, a.clinicId],
}

function reduce(s, a) {
  switch (a.type) {
    case 'book': {
      const n = { ...s, appts: [...s.appts, a.appt] }
      if (a.patient) n.patients = [a.patient, ...s.patients]
      if (a.linkId) {
        n.links = patch(s.links, a.linkId, (l) => ({ uses: l.uses + 1 }))
        const tags = s.links.find((l) => l.id === a.linkId)?.tagIds || []
        n.patients = patch(n.patients, a.appt.patientId, (p) => ({ tags: [...new Set([...p.tags, ...tags])] }))
      }
      return n
    }
    case 'status': {
      const x = s.appts.find((v) => v.id === a.id)
      if (!x) return s
      let n = { ...s, appts: patch(s.appts, a.id, { status: a.status }) }
      if (a.status === 'avbokad' && x.status !== 'block') n = autoOffer(n, { clinicId: x.clinicId, staffId: x.staffId, date: x.date, start: x.start, len: x.len })
      if (a.status === 'utebliven' && s.settings.noShowFollowup)
        n.followups = [...n.followups, { id: `F-${a.id}`, patientId: x.patientId, staffId: x.staffId, clinicId: x.clinicId, due: TODAY, type: 'Ring upp', note: 'Uteblev från besöket. Skapad automatiskt.', status: 'öppen' }]
      return n
    }
    case 'move': return { ...s, appts: patch(s.appts, a.id, { date: a.date, start: a.start, staffId: a.staffId }) }
    case 'patientAdd': return { ...s, patients: [a.item, ...s.patients] }
    case 'patientPatch': return { ...s, patients: patch(s.patients, a.id, a.patch) }
    case 'tagToggle': return { ...s, patients: patch(s.patients, a.id, (p) => ({ tags: p.tags.includes(a.tagId) ? p.tags.filter((t) => t !== a.tagId) : [...p.tags, a.tagId] })) }
    case 'tagAdd': return { ...s, tags: [...s.tags, a.item] }
    case 'tagRemove': return { ...s, tags: s.tags.filter((t) => t.id !== a.id) }
    case 'note': return { ...s, notes: { ...s.notes, [a.note.id]: a.note } }
    case 'wlAdd': return { ...s, waitlist: [...s.waitlist, a.item] }
    case 'wlRemove': return { ...s, waitlist: s.waitlist.filter((w) => w.id !== a.id) }
    case 'offer': return { ...s, waitlist: patch(s.waitlist, a.id, { status: 'erbjuden', offer: a.offer }) }
    case 'accept': {
      const w = s.waitlist.find((x) => x.id === a.id)
      if (!w?.offer) return s
      const appt = { id: a.apptId, patientId: w.patientId, clinicId: w.clinicId, staffId: w.offer.staffId, treatmentId: w.treatmentId, date: w.offer.date, start: w.offer.start, len: w.offer.len, status: 'bokad', source: 'väntelista' }
      return { ...s, appts: [...s.appts, appt], waitlist: s.waitlist.filter((x) => x.id !== a.id) }
    }
    case 'decline': {
      const w = s.waitlist.find((x) => x.id === a.id)
      if (!w?.offer) return s
      const n = { ...s, waitlist: patch(s.waitlist, a.id, { status: 'väntar', offer: null, declined: [...w.declined, slotKey(w.offer)] }) }
      return autoOffer(n, w.offer)
    }
    case 'fuAdd': return { ...s, followups: [...s.followups, a.item] }
    case 'fuPatch': return { ...s, followups: patch(s.followups, a.id, a.patch) }
    case 'sickAdd': return { ...s, sick: [a.item, ...s.sick] }
    case 'sickPatch': return { ...s, sick: patch(s.sick, a.id, a.patch) }
    case 'linkAdd': return { ...s, links: [a.item, ...s.links] }
    case 'linkPatch': return { ...s, links: patch(s.links, a.id, a.patch) }
    case 'linkOpen': return { ...s, links: patch(s.links, a.id, (l) => ({ opens: l.opens + 1 })) }
    case 'setting': return { ...s, settings: { ...s.settings, [a.key]: a.value } }
    case 'symptom': return { ...s, symptoms: { ...s.symptoms, [a.id]: a.value } }
    case 'userAdd': return { ...s, users: [...s.users, a.item] }
    case 'userPatch': return { ...s, users: patch(s.users, a.id, a.patch) }
    case 'clinicAdd': return { ...s, clinics: [...s.clinics, a.item], flags: { ...s.flags, [a.item.id]: { vantelista: true, intyg: true, minasidor: true } } }
    case 'clinicPatch': return { ...s, clinics: patch(s.clinics, a.id, a.patch) }
    case 'flag': return { ...s, flags: { ...s.flags, [a.clinicId]: { ...s.flags[a.clinicId], [a.key]: a.value } } }
    default: return s
  }
}
function step(s, a) {
  const n = reduce(s, a)
  const l = LOG[a.type]?.(s, a)
  if (!l) return n
  const clinicId = l[2] ?? s.appts.find((x) => x.id === a.id)?.clinicId ?? patient(s, a.id)?.clinicId ?? 'ost'
  return { ...n, log: [{ id: a.aid, at: `${TODAY}T${hm(NOW)}`, by: a.by, kind: l[0], text: l[1], clinicId }, ...n.log] }
}

let counter = 0
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(counter++).toString(36)}`
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}
const save = (a) => {
  try { localStorage.setItem(KEY, JSON.stringify(a)) } catch { /* privat läge: demon fungerar ändå */ }
}
const who = () => (location.hash.startsWith('#/admin') ? 'Elsa Nordlund' : location.hash.startsWith('#/super') ? 'Karin Sjöholm' : 'Patient via webben')

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const actions = useRef(null)
  if (!actions.current) actions.current = load()
  const [s, setS] = useState(() => actions.current.reduce(step, SEED))
  const [toasts, setToasts] = useState([])
  const cur = useRef(s)

  const act = useCallback((type, payload = {}) => {
    const a = { by: who(), ...payload, type, aid: uid('a') }
    actions.current = [...actions.current, a]
    save(actions.current)
    cur.current = step(cur.current, a)
    setS(cur.current)
    return a.aid
  }, [])
  const undo = useCallback((aid) => {
    actions.current = actions.current.filter((a) => a.aid !== aid)
    save(actions.current)
    cur.current = actions.current.reduce(step, SEED)
    setS(cur.current)
  }, [])
  const toast = useCallback((text, undoId) => {
    const id = uid('t')
    setToasts([{ id, text, undoId }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6500)
  }, [])
  const reset = useCallback(() => {
    actions.current = []
    save([])
    cur.current = SEED
    setS(SEED)
  }, [])

  const value = useMemo(() => ({ s, act, undo, toast, reset, get: () => cur.current }), [s, act, undo, toast, reset])
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <span>{t.text}</span>
            {t.undoId && <button onClick={() => { undo(t.undoId); setToasts((x) => x.filter((y) => y.id !== t.id)) }}>Ångra</button>}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
