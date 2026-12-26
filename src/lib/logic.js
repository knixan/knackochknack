import { TODAY, NOW, addDays, isClosed, weekday, diffDays } from './dates.js'
import { treatment } from '../data/clinic.js'
import { demoNote } from '../data/notes.js'

const memo = (fn) => {
  const m = new WeakMap()
  return (arr) => {
    if (!m.has(arr)) m.set(arr, fn(arr))
    return m.get(arr)
  }
}
const group = (key) => (arr) => {
  const m = new Map()
  for (const a of arr) {
    const k = key(a)
    if (m.has(k)) m.get(k).push(a)
    else m.set(k, [a])
  }
  return m
}
const byDateIx = memo(group((a) => a.date))
const byPatientIx = memo(group((a) => a.patientId))
const patientIx = memo((arr) => new Map(arr.map((p) => [p.id, p])))

export const onDate = (st, date) => byDateIx(st.appts).get(date) || []
export const ofPatient = (st, pid) => byPatientIx(st.appts).get(pid) || []
export const patient = (st, id) => patientIx(st.patients).get(id)
export const user = (st, id) => st.users.find((u) => u.id === id)
export const live = (a) => a.status !== 'avbokad' && a.status !== 'utebliven'

export const STATUS = {
  bokad: 'Bokad', ankommen: 'I väntrummet', pagar: 'Pågår', klar: 'Klar', utebliven: 'Uteblev', avbokad: 'Avbokad', block: 'Frånvaro',
}

// Upptagna intervall, inklusive tider som just nu är erbjudna via väntelistan.
export function busy(st, staffId, date, skipId) {
  const out = [[720, 780]]
  for (const a of onDate(st, date)) if (a.staffId === staffId && a.id !== skipId && a.status !== 'avbokad') out.push([a.start, a.start + a.len])
  for (const w of st.waitlist) if (w.status === 'erbjuden' && w.id !== skipId && w.offer.staffId === staffId && w.offer.date === date) out.push([w.offer.start, w.offer.start + w.offer.len])
  return out
}
export const fits = (st, staffId, date, start, len, skipId) =>
  start >= 480 && start + len <= 1020 && !isClosed(date) && busy(st, staffId, date, skipId).every(([a, b]) => start + len <= a || start >= b)

export function staffFor(st, clinicId, treatmentId) {
  const t = treatment(treatmentId)
  return st.users.filter((u) => u.clinicId === clinicId && u.role === t.role && u.active)
}
const inPart = (start, part) => part === 'any' || !part || (part === 'fm' ? start < 720 : start >= 720)

export function slotsOn(st, { clinicId, treatmentId, staffId, date, part, days }) {
  if (isClosed(date) || date < TODAY || (days && !days.includes(weekday(date)))) return []
  const len = treatment(treatmentId).min
  const out = []
  for (const u of staffFor(st, clinicId, treatmentId)) {
    if (staffId && u.id !== staffId) continue
    const b = busy(st, u.id, date)
    for (let s = 480; s + len <= 1020; s += 30) {
      if (date === TODAY && s < NOW + 30) continue
      if (inPart(s, part) && b.every(([x, y]) => s + len <= x || s >= y)) out.push({ date, start: s, staffId: u.id, len, clinicId })
    }
  }
  return out.sort((a, b) => a.start - b.start)
}
export function firstSlots(st, q, limit = 1, from = TODAY, horizon = 30) {
  const out = []
  for (let i = 0; i < horizon && out.length < limit; i++) {
    const seen = new Set()
    for (const s of slotsOn(st, { ...q, date: addDays(from, i) })) {
      if (seen.has(s.start) || out.length >= limit) continue
      seen.add(s.start)
      out.push(s)
    }
  }
  return out
}

const slotKey = (s) => `${s.staffId}|${s.date}|${s.start}`
// Rangordnar väntelistan mot en ledig tid: akuta först, sedan längst väntetid.
export function matches(st, slot) {
  const u = user(st, slot.staffId)
  return st.waitlist
    .filter((w) => {
      const t = treatment(w.treatmentId)
      return w.status === 'väntar' && w.clinicId === slot.clinicId && t.role === u.role && t.min <= slot.len &&
        w.days.includes(weekday(slot.date)) && inPart(slot.start, w.part) && (!w.staffId || w.staffId === slot.staffId) && !w.declined.includes(slotKey(slot))
    })
    .sort((a, b) => (a.prio === 'akut' ? 0 : 1) - (b.prio === 'akut' ? 0 : 1) || a.added.localeCompare(b.added))
}
export function autoOffer(st, slot) {
  if (!st.settings.autoWaitlist || slot.date < TODAY || (slot.date === TODAY && slot.start < NOW + 30)) return st
  const w = matches(st, slot)[0]
  if (!w) return st
  const offer = { ...slot, len: treatment(w.treatmentId).min }
  return { ...st, waitlist: st.waitlist.map((x) => (x.id === w.id ? { ...x, status: 'erbjuden', offer } : x)) }
}
export { slotKey }

export const sickEnd = (s) => s.periods[s.periods.length - 1].to
export const sickNow = (s) => s.periods.find((p) => p.from <= TODAY && p.to >= TODAY)
export const SICK_STATUS = { begärd: 'Begärd av patient', utkast: 'Utkast', läkare: 'Väntar på läkare', signerad: 'Signerad', avslagen: 'Avböjd' }

export function autoTags(st, p) {
  const v = ofPatient(st, p.id)
  const out = []
  const real = v.filter((a) => live(a))
  const first = real.find((a) => a.treatmentId === 'nybesok')
  if (diffDays(p.created, TODAY) <= 30 && (!first || first.date >= addDays(TODAY, -30))) out.push('ny')
  if (v.some((a) => a.status === 'utebliven' && a.date >= addDays(TODAY, -90))) out.push('uteblev')
  if (st.sick.some((s) => s.patientId === p.id && s.status === 'signerad' && sickNow(s))) out.push('sjukskriven')
  return out
}
export const allTags = (st, p) => [...new Set([...autoTags(st, p), ...p.tags])].map((id) => st.tags.find((t) => t.id === id)).filter(Boolean)

export function notesOf(st, pid) {
  const p = patient(st, pid)
  const done = ofPatient(st, pid).filter((a) => a.status === 'klar')
  const out = done.map((a, i) => st.notes[a.id] || (needsNote(st, a) ? null : demoNote(a, p, i, done.length))).filter(Boolean)
  for (const n of Object.values(st.notes)) if (n.patientId === pid && !done.some((a) => a.id === n.id)) out.push(n)
  return out.sort((a, b) => b.date.localeCompare(a.date))
}
// Dagens avslutade besök saknar anteckning tills någon skrivit den.
export const needsNote = (st, a) => a.status === 'klar' && a.date === TODAY && !st.notes[a.id]?.signed

export const occupancy = (st, date, staffIds) => {
  if (isClosed(date) || !staffIds.length) return 0
  let m = 0
  for (const a of onDate(st, date)) if (staffIds.includes(a.staffId) && a.status !== 'avbokad') m += a.len
  return Math.min(1, m / (staffIds.length * 480))
}
