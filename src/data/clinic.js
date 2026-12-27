export const CLINICS = [
  { id: 'ost', name: 'Östermalm', city: 'Stockholm', address: 'Almviksgatan 12', phone: '08-465 004 10', since: '2017-03-06',
    text: 'Vår första mottagning. Fyra behandlingsrum i en lugn innergård, två trappor från gatan.', way: 'Fem minuters promenad från tunnelbanan. Hiss finns.' },
  { id: 'sod', name: 'Södermalm', city: 'Stockholm', address: 'Björkhagsgränd 4', phone: '08-465 004 20', since: '2019-09-02',
    text: 'Ljus lokal med eget rehabgym. Här börjar många direkt med träning efter behandlingen.', way: 'Cykelställ i porten och entré i gatuplan.' },
  { id: 'gbg', name: 'Linné', city: 'Göteborg', address: 'Sjöbergsgatan 21', phone: '031-390 06 10', since: '2021-02-01',
    text: 'Mottagning i en sekelskiftesvåning med högt i tak och fem behandlingsrum.', way: 'Spårvagn stannar utanför. Hiss finns.' },
  { id: 'mal', name: 'Västra Hamnen', city: 'Malmö', address: 'Kajplatsen 9', phone: '040-628 04 10', since: '2023-08-21',
    text: 'Vår nyaste mottagning, med utsikt över vattnet och tidiga morgontider.', way: 'Parkering i huset. Entré i gatuplan.' },
]

export const TREATMENTS = [
  { id: 'nybesok', name: 'Nybesök kiropraktik', short: 'Nybesök', min: 60, price: 1450, role: 'kiropraktor',
    text: 'Samtal, undersökning och första behandling. Du går hem med en skriftlig plan.' },
  { id: 'aterbesok', name: 'Återbesök kiropraktik', short: 'Återbesök', min: 30, price: 850, role: 'kiropraktor',
    text: 'Vi följer upp planen, behandlar och justerar dina övningar.' },
  { id: 'akut', name: 'Akuttid ryggskott', short: 'Akuttid', min: 45, price: 1650, role: 'kiropraktor',
    text: 'För dig som har låst dig. Vi håller tider öppna varje dag för akuta besvär.' },
  { id: 'naprapati', name: 'Naprapatbehandling', short: 'Naprapat', min: 45, price: 990, role: 'naprapat',
    text: 'Behandling av muskler och leder, ofta vid belastning från arbete eller idrott.' },
  { id: 'rehab', name: 'Rehabträning', short: 'Rehab', min: 45, price: 950, role: 'fysioterapeut',
    text: 'Individuell träning med fysioterapeut, med program i Mina sidor.' },
  { id: 'lakare', name: 'Läkarbedömning', short: 'Läkare', min: 30, price: 1900, role: 'lakare',
    text: 'Medicinsk bedömning vid behov av remiss, läkemedel eller läkarintyg.' },
]

export const ROLES = {
  kiropraktor: 'Leg. kiropraktor',
  naprapat: 'Leg. naprapat',
  fysioterapeut: 'Leg. fysioterapeut',
  lakare: 'Leg. läkare',
  reception: 'Reception',
  superadmin: 'Superadmin',
}

const s = (id, name, role, clinicId, bio, extra) => ({ id, name, role, clinicId, bio, active: true, mfa: true, ...extra })
export const STAFF = [
  s('elsa', 'Elsa Nordlund', 'kiropraktor', 'ost', 'Verksamhetschef. Arbetar mest med långvarig ländryggssmärta.', { chief: true }),
  s('viktor', 'Viktor Almgren', 'kiropraktor', 'ost', 'Nacke och huvudvärk, ofta hos dig som arbetar vid skärm.'),
  s('maja', 'Maja Lindqvist', 'naprapat', 'ost', 'Löpare och skidåkare är hennes vanligaste patienter.'),
  s('kristian', 'Kristian Engström', 'fysioterapeut', 'ost', 'Rehab efter ryggskott och diskbråck.'),
  s('ingrid', 'Ingrid Falk', 'lakare', 'ost', 'Specialist i allmänmedicin. Bedömer remisser och intyg.'),
  s('sofia', 'Sofia Bergman', 'reception', 'ost', ''),
  s('johan', 'Johan Ekdahl', 'kiropraktor', 'sod', 'Behandlar hela rörelsekedjan, från fot till nacke.', { chief: true }),
  s('leila', 'Leila Haddad', 'kiropraktor', 'sod', 'Bäcken och ländrygg under och efter graviditet.'),
  s('oskar', 'Oskar Wennberg', 'naprapat', 'sod', 'Axlar, armbågar och tungt kroppsarbete.', { mfa: false }),
  s('tilda', 'Tilda Sandström', 'fysioterapeut', 'sod', 'Ansvarar för rehabgymmet och gruppträningen.'),
  s('per', 'Per Holmgren', 'lakare', 'sod', 'Specialist i ortopedi. Bedömer när behandling inte räcker.'),
  s('nora', 'Nora Åkesson', 'reception', 'sod', ''),
  s('frida', 'Frida Kjellberg', 'kiropraktor', 'gbg', 'Försiktiga tekniker för dig som inte vill knäckas.', { chief: true }),
  s('anton', 'Anton Rosell', 'kiropraktor', 'gbg', 'Bröstrygg, revben och andningsrelaterad smärta.'),
  s('selma', 'Selma Yilmaz', 'naprapat', 'gbg', 'Dansare och musiker med överbelastning.'),
  s('gustav', 'Gustav Hedin', 'fysioterapeut', 'gbg', 'Styrka och återgång till idrott.'),
  s('helena', 'Helena Brandt', 'lakare', 'gbg', 'Specialist i rehabiliteringsmedicin.'),
  s('ida', 'Ida Martinsson', 'reception', 'gbg', '', { mfa: false }),
  s('hugo', 'Hugo Palmkvist', 'kiropraktor', 'mal', 'Ryggskott och akuta låsningar.', { chief: true }),
  s('stina', 'Stina Törnblom', 'kiropraktor', 'mal', 'Nacke, käke och spänningshuvudvärk.'),
  s('daniel', 'Daniel Kovacs', 'naprapat', 'mal', 'Rygg och höft hos golfare och cyklister.'),
  s('alva', 'Alva Nyström', 'fysioterapeut', 'mal', 'Långvarig smärta och trygg rörelse.'),
  s('mats', 'Mats Ljungdahl', 'lakare', 'mal', 'Specialist i allmänmedicin.'),
  s('wilma', 'Wilma Persson', 'reception', 'mal', ''),
  s('karin', 'Karin Sjöholm', 'superadmin', null, ''),
  s('david', 'David Öberg', 'superadmin', null, ''),
]
export const ME = 'elsa'
export const isClinical = (u) => !['reception', 'superadmin'].includes(u.role)

export const AREAS = [
  { id: 'nacke', name: 'Nacke', segs: 'C', range: 'C1–C7', icd: 'M54.2', dx: 'Cervikalgi', focus: ['C5', 'C6'], treatment: 'nybesok',
    feel: 'Stelhet, huvudvärk som börjar i nacken, svårt att vrida på huvudet.',
    we: 'Vi undersöker rörlighet och nervpåverkan och behandlar med mjuk ledmobilisering. Du får två övningar som tar tre minuter om dagen.' },
  { id: 'brostrygg', name: 'Bröstrygg', segs: 'T', range: 'Th1–Th12', icd: 'M54.6', dx: 'Smärtor i bröstryggen', focus: ['T5', 'T6'], treatment: 'nybesok',
    feel: 'Hugg mellan skulderbladen, tungt att ta djupa andetag, trött hållning.',
    we: 'Vi behandlar bröstrygg och revben och ser över hur du sitter, lyfter och andas.' },
  { id: 'landrygg', name: 'Ländrygg', segs: 'L', range: 'L1–L5', icd: 'M54.5', dx: 'Lumbago', focus: ['L4', 'L5'], treatment: 'akut',
    feel: 'Ryggskott, molande värk eller smärta som strålar ner i benet.',
    we: 'Vi utesluter först sådant som kräver läkare. Sedan lindrar vi, får igång rörelsen och planerar vägen tillbaka.' },
  { id: 'backen', name: 'Bäcken', segs: 'S', range: 'Korsben och SI-led', icd: 'M53.3', dx: 'Sakrokockygeala sjukdomar', focus: ['S'], treatment: 'nybesok',
    feel: 'Smärta långt ner i ryggen på ena sidan, ont när du vänder dig i sängen.',
    we: 'Vi testar bäckenlederna, behandlar och bygger stabilitet tillsammans med fysioterapeut.' },
]

export const PARTS = { any: 'Hela dagen', fm: 'Förmiddag', em: 'Eftermiddag' }
export const DAYS = ['mån', 'tis', 'ons', 'tor', 'fre']
export const kr = (n) => `${n.toLocaleString('sv-SE')}\u00a0kr`
export const clinic = (id) => CLINICS.find((c) => c.id === id)
export const treatment = (id) => TREATMENTS.find((t) => t.id === id)
export const area = (id) => AREAS.find((a) => a.id === id)
export const seg = (s) => s.replace(/^T/, 'Th').replace(/^S$/, 'Korsben')
