const pad = (n) => String(n).padStart(2, '0')
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
export const addDays = (iso, n) => {
  const d = parse(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5)
export const weekday = (iso) => parse(iso).getDay() || 7
export const monday = (iso) => addDays(iso, 1 - weekday(iso))

// Fasta helgdagar. Mottagningen är också stängd lördag och söndag.
const HOLIDAYS = ['01-01', '01-06', '05-01', '06-06', '12-24', '12-25', '12-26', '12-31']
export const isClosed = (iso) => weekday(iso) > 5 || HOLIDAYS.includes(iso.slice(5))
export const nextOpen = (iso) => {
  while (isClosed(iso)) iso = addDays(iso, 1)
  return iso
}

// Demon utgår alltid från närmaste öppna vardag, klockan 10.20,
// så att kalendern aldrig är tom när mockupen visas.
export const TODAY = nextOpen(toISO(new Date()))
export const NOW = 10 * 60 + 20

const f = (opts) => {
  const i = new Intl.DateTimeFormat('sv-SE', opts)
  return (iso) => i.format(parse(iso)).replace(/\./g, '')
}
export const fDay = f({ weekday: 'short', day: 'numeric', month: 'short' })
export const fLong = f({ weekday: 'long', day: 'numeric', month: 'long' })
export const fDate = f({ day: 'numeric', month: 'short', year: 'numeric' })
export const fShort = f({ day: 'numeric', month: 'short' })
export const fWeekday = f({ weekday: 'short' })
export const fMonth = f({ month: 'long', year: 'numeric' })
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export const hm = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
export const toMin = (s) => {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}
export const relDay = (iso) => {
  const n = diffDays(TODAY, iso)
  if (n === 0) return 'i dag'
  if (n === 1) return 'i morgon'
  if (n === -1) return 'i går'
  return n < 0 ? `för ${-n} dagar sedan` : `om ${n} dagar`
}
export const weekNo = (iso) => {
  const d = parse(iso)
  d.setDate(d.getDate() + 4 - (d.getDay() || 7))
  return Math.ceil(((d - new Date(d.getFullYear(), 0, 1, 12)) / 864e5 + 1) / 7)
}
export const age = (birth) => {
  const b = parse(birth)
  const t = parse(TODAY)
  return t.getFullYear() - b.getFullYear() - (toISO(t).slice(5) < birth.slice(5) ? 1 : 0)
}
