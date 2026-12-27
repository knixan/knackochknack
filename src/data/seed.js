import { CLINICS, STAFF, TREATMENTS, AREAS, isClinical } from './clinic.js'
import { TODAY, NOW, addDays, isClosed, diffDays, nextOpen } from '../lib/dates.js'

const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const FIRST = 'Anna Erik Lars Karin Anders Maria Johan Eva Per Kristina Nils Lena Karl Sara Emma Mikael Elin Jan Malin Fredrik Linnea Peter Hanna Magnus Ida Jonas Sofie Andreas Julia Stefan Amanda Daniel Ulla Mattias Lovisa Henrik Agnes Oscar Vera Simon Astrid Emil Maryam Ali Fatima Yusuf Milena Goran Aino Mikko Hedda Axel Tuva Rasmus Klara Isak Ebba Filip Saga Albin'.split(' ')
const LAST = 'Andersson Johansson Karlsson Nilsson Eriksson Larsson Olsson Persson Svensson Gustafsson Pettersson Jonsson Jansson Hansson Bengtsson Lindberg Jakobsson Magnusson Olofsson Lindström Axelsson Lundberg Bergström Lundgren Berg Mattsson Fransson Danielsson Söderberg Engström Hassan Forsberg Lund Sjögren Ahmed Holm Björk Wallin Eklund Sandberg Nyberg Kovačević Virtanen Norén Hellström Dahl'.split(' ')
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')

export const TAG_SEED = [
  { id: 'ny', name: 'Ny patient', tone: 'blue', rule: 'Första besöket är bokat eller gjordes de senaste 30 dagarna' },
  { id: 'uteblev', name: 'Uteblivit', tone: 'red', rule: 'Uteblivit från minst ett besök de senaste 90 dagarna' },
  { id: 'sjukskriven', name: 'Sjukskriven', tone: 'amber', rule: 'Har en pågående sjukskrivning' },
  { id: 'ejmanip', name: 'Ej manipulation', tone: 'red' },
  { id: 'foretag', name: 'Företagsavtal', tone: 'pine' },
  { id: 'idrott', name: 'Idrottare', tone: 'sage' },
  { id: 'tolk', name: 'Behöver tolk', tone: 'blue' },
  { id: 'medlem', name: 'Årsplan', tone: 'pine' },
]
const MANUAL = ['ejmanip', 'foretag', 'idrott', 'tolk', 'medlem']

export function buildSeed() {
  const r = rng(20417)
  const pick = (a) => a[Math.floor(r() * a.length)]
  const sizes = { ost: 432, sod: 318, gbg: 301, mal: 233 }
  const patients = []
  const featured = [
    ['Astrid', 'Hellström', '1986-05-14', 'landrygg', ['foretag']],
    ['Emil', 'Sandberg', '1991-11-02', 'nacke', []],
    ['Maryam', 'Hassan', '1979-08-23', 'landrygg', ['tolk']],
    ['Henrik', 'Wallin', '1968-02-09', 'brostrygg', ['medlem']],
    ['Tuva', 'Norén', '1998-07-30', 'backen', ['idrott']],
    ['Lars', 'Engström', '1957-10-18', 'nacke', ['ejmanip', 'medlem']],
  ]
  for (const c of CLINICS) {
    const chiros = STAFF.filter((u) => u.clinicId === c.id && ['kiropraktor', 'naprapat'].includes(u.role))
    for (let i = 0; i < sizes[c.id]; i++) {
      const n = patients.length
      const f = c.id === 'ost' && featured[i]
      const first = f ? f[0] : pick(FIRST)
      const last = f ? f[1] : pick(LAST)
      const year = 1942 + Math.floor(r() * 64)
      const birth = f ? f[2] : `${year}-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 28)).padStart(2, '0')}`
      const created = addDays(TODAY, -110 - Math.floor(r() * Math.max(30, Math.min(900, diffDays(c.since, TODAY) - 110))))
      patients.push({
        id: `P${1001 + n}`, first, last, name: `${first} ${last}`, birth,
        phone: `070-174 06 ${String(5 + (n % 95)).padStart(2, '0')}`,
        email: `${slug(first)}.${slug(last)}@exempel.se`,
        clinicId: c.id, staffId: f ? 'elsa' : pick(chiros).id,
        area: f ? f[3] : pick(['landrygg', 'landrygg', 'nacke', 'nacke', 'brostrygg', 'backen']),
        tags: f ? f[4] : r() < 0.3 ? [pick(MANUAL)] : [],
        portal: f ? true : r() < 0.71, created,
      })
    }
  }

  // Bokningar: tolv veckor bakåt och fyra veckor framåt för varje behandlare.
  const appts = []
  let id = 40000
  const last = {}
  const seen = {}
  const byClinic = {}
  const byStaff = {}
  for (const p of patients) {
    ;(byClinic[p.clinicId] ||= []).push(p)
    ;(byStaff[p.staffId] ||= []).push(p)
  }
  // Var fjärde patient är ny under perioden och får sitt första besök då.
  const from = {}
  for (const p of patients) if (p.id > 'P1006' && r() < 0.26) from[p.id] = -80 + Math.floor(r() * 92)
  const docs = STAFF.filter(isClinical)
  for (let d = -84; d <= 28; d++) {
    const date = addDays(TODAY, d)
    if (isClosed(date)) continue
    for (const u of docs) {
      const load = { kiropraktor: 0.8, naprapat: 0.7, fysioterapeut: 0.62, lakare: 0.45 }[u.role]
      const fill = d <= 0 ? load + (d === 0 ? 0.08 : 0) : load * Math.max(0.3, 1 - d * 0.032)
      const pool = byStaff[u.id] || byClinic[u.clinicId]
      let t = 480
      while (t < 1020) {
        if (t >= 720 && t < 780) t = 780
        let tr = TREATMENTS.find((x) => x.role === u.role)
        let p = null
        if (r() < fill) {
          for (let k = 0; k < 8 && !p; k++) {
            const c = pick(pool)
            if ((last[c.id] === undefined || d - last[c.id] >= 6) && d >= (from[c.id] ?? -99) && (u.role === 'kiropraktor' || seen[c.id] || from[c.id] === undefined)) p = c
          }
          if (d === 0 && u.id === 'elsa' && t < 720) p = { 480: patients[3], 510: patients[5], 540: patients[4] }[t] || p
        }
        if (u.role === 'kiropraktor') {
          const fresh = p && !seen[p.id] && from[p.id] !== undefined
          const kind = fresh ? 'nybesok' : p && r() < 0.06 ? 'akut' : 'aterbesok'
          tr = TREATMENTS.find((x) => x.id === kind)
          if (fresh) p.created = addDays(date, -2 - Math.floor(r() * 6))
          if (p && p.created > TODAY) p.created = TODAY
        }
        const len = tr.min
        const edge = t < 720 ? 720 : 1020
        if (t + len > edge) { t = edge; continue }
        if (p) {
          const x = r()
          let status = 'bokad'
          if (d < 0) status = x < 0.035 ? 'utebliven' : x < 0.085 ? 'avbokad' : 'klar'
          else if (d === 0) status = t + len <= NOW ? (x < 0.05 && u.id !== 'elsa' ? 'utebliven' : 'klar') : t <= NOW ? 'pagar' : t <= NOW + 15 ? 'ankommen' : 'bokad'
          appts.push({ id: `B${id++}`, patientId: p.id, clinicId: u.clinicId, staffId: u.id, treatmentId: tr.id, date, start: t, len, status,
            source: pick(['webb', 'webb', 'webb', 'reception', 'länk', 'mina sidor']) })
          last[p.id] = d
          seen[p.id] = (seen[p.id] || 0) + 1
        }
        t += len
      }
    }
  }
  // Huvudpersonen i demon har alltid ett pågående besök och ett kommande.
  const hero = patients[0]
  const free = (date, start, len, staffId, keep) => {
    for (let i = appts.length - 1; i >= 0; i--) {
      const a = appts[i]
      if (a.date === date && a.staffId === staffId && a.start < start + len && start < a.start + a.len && !keep) appts.splice(i, 1)
    }
  }
  for (let i = appts.length - 1; i >= 0; i--) if (appts[i].patientId === hero.id) appts.splice(i, 1)
  const put = (o, offset, start, staffId, treatmentId, status) => {
    const date = offset === 0 ? TODAY : nextOpen(addDays(TODAY, offset))
    const len = TREATMENTS.find((x) => x.id === treatmentId).min
    free(date, start, len, staffId)
    appts.push({ id: `B${id++}`, patientId: o.id, clinicId: 'ost', staffId, treatmentId, date, start, len, status, source: 'mina sidor' })
  }
  hero.created = addDays(TODAY, -38)
  put(hero, -35, 600, 'elsa', 'nybesok', 'klar')
  put(hero, -27, 600, 'elsa', 'aterbesok', 'klar')
  put(hero, -20, 540, 'ingrid', 'lakare', 'klar')
  put(hero, -14, 570, 'elsa', 'aterbesok', 'klar')
  put(hero, -7, 840, 'kristian', 'rehab', 'klar')
  put(hero, 0, 600, 'elsa', 'aterbesok', 'pagar')
  put(hero, 8, 570, 'elsa', 'aterbesok', 'bokad')
  for (let i = appts.length - 1; i >= 0; i--) if (appts[i].patientId === patients[1].id && appts[i].date === TODAY) appts.splice(i, 1)
  put(patients[1], 0, 630, 'elsa', 'aterbesok', 'ankommen')
  appts.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)

  const el = byClinic.ost
  const wl = (i, p, treatmentId, days, part, prio, ago, staffId = null, clinicId = p.clinicId) =>
    ({ id: `W${i}`, patientId: p.id, clinicId, treatmentId, staffId, days, part, prio, added: addDays(TODAY, -ago), status: 'väntar', declined: [] })
  const waitlist = [
    wl(1, el[14], 'aterbesok', [1, 2, 3, 4, 5], 'any', 'akut', 2),
    wl(2, el[21], 'aterbesok', [1, 2, 3], 'fm', 'normal', 9, 'elsa'),
    wl(3, el[33], 'nybesok', [1, 2, 3, 4, 5], 'em', 'normal', 6),
    wl(4, el[47], 'naprapati', [2, 4], 'any', 'normal', 4),
    wl(5, el[58], 'rehab', [1, 3, 5], 'fm', 'normal', 12, 'kristian'),
    wl(6, el[72], 'aterbesok', [1, 2, 3, 4, 5], 'em', 'normal', 3),
    wl(7, el[90], 'lakare', [1, 2, 3, 4, 5], 'any', 'akut', 1),
    wl(8, byClinic.sod[12], 'aterbesok', [1, 2, 3, 4, 5], 'any', 'normal', 5),
    wl(9, byClinic.sod[30], 'nybesok', [1, 2, 3, 4, 5], 'fm', 'akut', 1),
    wl(10, byClinic.gbg[8], 'aterbesok', [1, 2, 3, 4, 5], 'any', 'normal', 7),
    wl(11, byClinic.gbg[25], 'rehab', [1, 2, 3, 4, 5], 'em', 'normal', 3),
    wl(12, byClinic.mal[17], 'aterbesok', [1, 2, 3, 4, 5], 'any', 'akut', 2),
  ]

  const fu = (i, p, due, type, note, staffId = p.staffId) => ({ id: `F${i}`, patientId: p.id, staffId, clinicId: p.clinicId, due: due > 0 ? nextOpen(addDays(TODAY, due)) : addDays(TODAY, due), type, note, status: 'öppen' })
  const followups = [
    fu(1, patients[2], -3, 'Ring upp', 'Fortfarande domning i vänster fot? Ta ställning till läkarbedömning.'),
    fu(2, patients[4], -1, 'Skicka övningar', 'Lovade nya bäckenövningar inför tävlingshelgen.'),
    fu(3, patients[0], 0, 'Plan för återgång', 'Stäm av nedtrappning till 50 procent med Ingrid.'),
    fu(4, patients[3], 0, 'Smärtskattning', 'Tredje mätningen i planen.'),
    fu(5, patients[5], 2, 'Ring upp', 'Hör hur nacken svarade på den mjukare tekniken.'),
    fu(6, el[40], 4, 'Nytt besök', 'Ville ha en kontroll men hittade ingen tid som passade.', 'elsa'),
    fu(7, el[52], 6, 'Smärtskattning', 'Första mätningen efter avslutad plan.', 'viktor'),
    fu(8, byClinic.sod[5], 0, 'Ring upp', 'Osäker på om träningen ökade smärtan.'),
    fu(9, byClinic.gbg[9], -2, 'Skicka övningar', 'Program för bröstrygg.'),
    fu(10, byClinic.mal[3], 1, 'Nytt besök', 'Behöver en tid före sin resa.'),
  ]

  const dx = (p) => AREAS.find((a) => a.id === p.area)
  const sl = (i, p, periods, status, extra = {}) => ({
    id: `S${i}`, patientId: p.id, clinicId: p.clinicId, staffId: p.staffId, icd: dx(p).icd, dx: dx(p).dx,
    periods: periods.map(([a, b, degree]) => ({ from: addDays(TODAY, a), to: addDays(TODAY, b), degree })),
    work: 'Kontorsarbete, mestadels sittande', limits: 'Kan inte sitta längre än 20 minuter i sträck. Undviker lyft över 5 kg.', status, ...extra,
  })
  const sick = [
    sl(1, patients[0], [[-20, -7, 100], [-6, 7, 75], [8, 21, 50]], 'signerad', { doctorId: 'ingrid' }),
    sl(2, patients[2], [[-10, 11, 100]], 'signerad', { doctorId: 'ingrid', work: 'Undersköterska, tunga lyft' }),
    sl(3, patients[1], [[0, 13, 50]], 'läkare', { doctorId: 'ingrid', work: 'Systemutvecklare' }),
    sl(4, patients[4], [[1, 14, 100]], 'begärd', { note: 'Jag kan inte stå längre än en halvtimme på jobbet i butiken.', work: 'Butiksarbete, stående' }),
    sl(5, el[26], [[-31, -4, 100], [-3, 10, 50]], 'signerad', { doctorId: 'ingrid', work: 'Snickare' }),
    sl(6, el[61], [[-16, 5, 50]], 'signerad', { doctorId: 'ingrid', work: 'Lärare' }),
    sl(7, byClinic.sod[7], [[-9, 12, 75]], 'signerad', { doctorId: 'per' }),
    sl(8, byClinic.gbg[14], [[-14, 14, 100]], 'signerad', { doctorId: 'helena' }),
    sl(9, byClinic.mal[22], [[2, 15, 50]], 'läkare', { doctorId: 'mats' }),
  ]

  const links = [
    { id: 'L1', slug: 'aterbesok-elsa', name: 'Återbesök hos Elsa', clinicId: 'ost', treatmentId: 'aterbesok', staffId: 'elsa', days: [1, 2, 3, 4, 5], part: 'any', expires: addDays(TODAY, 60), max: null, opens: 212, uses: 148, tagIds: [], active: true },
    { id: 'L2', slug: 'foretag-nybesok', name: 'Nybesök för företagskunder', clinicId: 'ost', treatmentId: 'nybesok', staffId: null, days: [1, 2, 3, 4], part: 'fm', expires: addDays(TODAY, 30), max: 40, opens: 57, uses: 23, tagIds: ['foretag'], active: true },
    { id: 'L3', slug: 'rehab-efter-ryggskott', name: 'Rehab efter ryggskott', clinicId: 'ost', treatmentId: 'rehab', staffId: 'kristian', days: [1, 3, 5], part: 'any', expires: addDays(TODAY, 90), max: null, opens: 96, uses: 61, tagIds: [], active: true },
    { id: 'L4', slug: 'lopning-host', name: 'Löparveckan i höstas', clinicId: 'ost', treatmentId: 'naprapati', staffId: 'maja', days: [1, 2, 3, 4, 5], part: 'any', expires: addDays(TODAY, -12), max: 50, opens: 131, uses: 50, tagIds: ['idrott'], active: false },
    { id: 'L5', slug: 'gravid-backen', name: 'Bäckensmärta vid graviditet', clinicId: 'sod', treatmentId: 'nybesok', staffId: 'leila', days: [1, 2, 3, 4, 5], part: 'any', expires: addDays(TODAY, 120), max: null, opens: 88, uses: 39, tagIds: [], active: true },
  ]

  const L = (ago, time, by, clinicId, kind, text) => ({ id: `G${ago}-${time}`, at: `${addDays(TODAY, -ago)}T${time}`, by, clinicId, kind, text })
  const log = [
    L(0, '10:02', 'Elsa Nordlund', 'ost', 'journal', `Öppnade journal ${patients[0].id}`),
    L(0, '09:47', 'Sofia Bergman', 'ost', 'bokning', 'Flyttade ett besök till Viktor Almgren'),
    L(0, '09:31', 'Leila Haddad', 'sod', 'journal', `Signerade anteckning för ${byClinic.sod[4].id}`),
    L(0, '09:12', 'Karin Sjöholm', null, 'konto', 'Bjöd in Wilma Persson till Västra Hamnen på nytt'),
    L(0, '08:55', 'Helena Brandt', 'gbg', 'intyg', `Signerade läkarintyg för ${byClinic.gbg[14].id}`),
    L(0, '08:04', 'Oskar Wennberg', 'sod', 'konto', 'Loggade in utan tvåstegsinloggning'),
    L(1, '16:40', 'Hugo Palmkvist', 'mal', 'journal', `Öppnade journal ${byClinic.mal[3].id}`),
    L(1, '15:22', 'David Öberg', null, 'drift', 'Slog på automatisk väntelista för Linné'),
    L(1, '13:18', 'Ida Martinsson', 'gbg', 'bokning', 'Avbokade ett besök, tiden gick till väntelistan'),
    L(1, '10:06', 'Ingrid Falk', 'ost', 'intyg', `Signerade läkarintyg för ${patients[2].id}`),
    L(4, '14:51', 'Stina Törnblom', 'mal', 'journal', `Öppnade journal ${byClinic.mal[40].id}`),
    L(5, '11:33', 'Karin Sjöholm', null, 'konto', 'Ändrade roll för Johan Ekdahl till verksamhetschef'),
  ]

  return {
    clinics: CLINICS.map((c) => ({ ...c, active: true })),
    users: STAFF, patients, appts, waitlist, followups, sick, links, log,
    tags: TAG_SEED, notes: {}, symptoms: {},
    settings: { autoWaitlist: true, reminders: true, noShowFollowup: true, painForm: true },
    flags: Object.fromEntries(CLINICS.map((c) => [c.id, { vantelista: true, intyg: true, minasidor: true }])),
    portalId: hero.id,
  }
}
