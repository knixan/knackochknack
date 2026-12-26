import { AREAS } from './clinic.js'

// Skapar trovärdiga demoanteckningar för genomförda besök. Allt innehåll är påhittat.
const T = {
  nacke: [
    ['Söker för stelhet i nacken sedan tre veckor. Huvudvärk mot slutet av arbetsdagen. Ingen domning.', 'Rotation åt höger begränsad till cirka 60 grader. Palpationsöm C5–C6. Neurologi utan anmärkning.', 'Mekanisk nacksmärta, sannolikt belastningsutlöst.', 'Ledmobilisering och mjukdelsbehandling. Två hemövningar. Återbesök om en vecka.'],
    ['Lättare i nacken några dagar efter förra besöket. Huvudvärk en gång sedan dess.', 'Rotationen har ökat till 70 grader. Mindre ömhet C5–C6.', 'Förväntad förbättring.', 'Fortsatt mobilisering. Lägger till uthållighetsövning för djupa nackmuskler.'],
    ['Arbetar full dag utan huvudvärk. Stel på morgonen.', 'I stort sett full rörlighet.', 'God utveckling enligt plan.', 'Glesar ut besöken. Smärtskattning via Mina sidor om två veckor.'],
  ],
  brostrygg: [
    ['Hugg mellan skulderbladen vid djupa andetag sedan en flytt. Ingen feber, ingen andnöd i vila.', 'Nedsatt rörlighet Th5–Th6, öm över revbensfäste vänster sida. Hjärta och lungor utan anmärkning enligt anamnes.', 'Segmentell låsning i bröstryggen.', 'Mobilisering av bröstrygg. Andningsövning två gånger per dag.'],
    ['Kan andas djupt utan smärta. Trött i ryggen efter långa möten.', 'Förbättrad sträckning. Kvarvarande ömhet Th6.', 'Förbättras.', 'Upprepar behandling. Rörelsepaus varje timme.'],
    ['Besvärsfri de flesta dagar.', 'Normal rörlighet.', 'Målet i planen är nästan nått.', 'Avslutar perioden efter ett sista besök.'],
  ],
  landrygg: [
    ['Akut smärta i ländryggen efter lyft. Strålar till höger skinka. Normal blås- och tarmfunktion.', 'Framåtböjning till knähöjd. Lasègue negativ. Kraft och reflexer liksidiga. Öm L4–L5.', 'Akut lumbago utan tecken på nervpåverkan.', 'Lätt mobilisering och avlastande lägen. Råd om att röra sig i vardagen. Läkarbedömning om domning uppstår.'],
    ['Går längre sträckor. Sover genom natten. Svårt att sitta mer än 20 minuter.', 'Framåtböjning till mitten av underbenet. Mindre muskelspänning.', 'Förväntat förlopp.', 'Behandling L4–L5. Börjar med höftfällning utan vikt. Bokar rehabtid.'],
    ['Har börjat arbeta deltid. Smärtan kommer mest på eftermiddagen.', 'Nära full rörlighet. Bra kontroll i höftfällning.', 'Klarar ökad belastning.', 'Ökar träningen. Planerar nedtrappning av sjukskrivning med läkare.'],
  ],
  backen: [
    ['Smärta på höger sida av korsbenet, värst när hen vänder sig i sängen.', 'Två av fyra provokationstester för SI-led positiva. Höftrörlighet normal.', 'SI-ledsrelaterad smärta.', 'Behandling av bäckenled. Bälte vid långa promenader. Stabilitetsövningar.'],
    ['Mindre ont på natten. Kan gå 30 minuter.', 'Ett provokationstest positivt.', 'Förbättras.', 'Fortsatt stabilitet och höftstyrka.'],
    ['Tränar nästan som vanligt.', 'Tester negativa.', 'Klar för egen träning.', 'Uppföljning om fyra veckor.'],
  ],
}
// Mellanliggande besök varierar så att journalen inte upprepar sig.
const MID = [
  ['Bättre i det stora hela, men en sämre dag efter mycket stillasittande.', 'Rörligheten är oförändrad sedan sist. Lätt muskelspänning.', 'Tillfällig variation, inget nytt fynd.', 'Fortsätter enligt plan. Kortare men tätare rörelsepauser.'],
  ['Gör övningarna de flesta dagar. Sover bra.', 'Bättre kontroll i övningarna. Mindre ömhet vid beröring.', 'Stadig förbättring.', 'Ökar motståndet i två övningar.'],
  ['Har provat att promenera i raskare takt utan ökad smärta.', 'Fri rörlighet i de flesta riktningar, stramar i ytterläget.', 'Tål mer belastning än tidigare.', 'Behandling som förra gången. Längre tid till nästa besök.'],
]
const ROLE = {
  lakare: ['Kommer för medicinsk bedömning på begäran av behandlaren. Inga nya symtom.', 'Gott allmäntillstånd. Neurologisk undersökning utan anmärkning.', 'Inget behov av röntgen i nuläget. Arbetsförmågan är nedsatt.', 'Bedömer underlag för intyg. Ny kontakt vid försämring.'],
  rehab: ['Motiverad till träning. Lätt träningsvärk efter förra passet.', 'Klarar tre set med god teknik. Tröttnar i sista setet.', 'Redo för nästa nivå.', 'Nytt program i Mina sidor. Två pass i veckan hemma.'],
}
export const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

export function demoNote(appt, patient, index, total) {
  const step = Math.min(2, index === 0 ? 0 : index >= total - 1 && total > 3 ? 2 : 1)
  const [s, o, a, p] = ROLE[appt.treatmentId] || (step === 1 && index > 1 ? MID[index % 3] : T[patient.area][step])
  const ar = AREAS.find((x) => x.id === patient.area)
  const start = 6 + (hash(patient.id) % 3)
  return { id: appt.id, apptId: appt.id, patientId: patient.id, staffId: appt.staffId, date: appt.date, s, o, a, p, segs: ar.focus,
    pain: Math.max(1, start - index - (index > 2 ? 0 : hash(appt.id) % 2)), signed: true }
}
export const TEMPLATES = {
  aterbesok: { name: 'Återbesök', s: 'Sedan förra besöket: ', o: 'Rörlighet: ', a: 'Utveckling enligt plan.', p: 'Behandling i dag: \nHemövningar: \nNästa besök: ' },
  nybesok: { name: 'Nybesök', s: 'Sökorsak: \nDebut: \nTidigare besvär: \nArbete och fritid: ', o: 'Inspektion: \nRörlighet: \nNeurologi: \nRöda flaggor: inga', a: 'Bedömning: ', p: 'Behandlingsplan: \nMål: ' },
  tomt: { name: 'Tom anteckning', s: '', o: '', a: '', p: '' },
}
