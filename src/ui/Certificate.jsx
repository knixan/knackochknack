import { Printer } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { patient, user } from '../lib/logic.js'
import { TODAY, fDate, hm } from '../lib/dates.js'
import { ROLES, treatment } from '../data/clinic.js'
import { Dialog } from './kit.jsx'
import { Logo } from './Spine.jsx'

export function Certificate({ sick, visit, onClose }) {
  const { s } = useStore()
  const x = sick || visit
  const p = patient(s, x.patientId)
  const c = s.clinics.find((k) => k.id === x.clinicId)
  const by = user(s, sick ? sick.doctorId : visit.staffId)
  return (
    <Dialog wide title={sick ? 'Läkarintyg' : 'Närvarointyg'} onClose={onClose} foot={<button className="btn" onClick={() => window.print()}><Printer size={17} />Skriv ut eller spara som PDF</button>}>
      <article className="cert"><header><Logo /><span>{c.name}, {c.city}<br />{c.address}<br />{c.phone}</span></header>
        <h3>{sick ? 'Intyg om nedsatt arbetsförmåga' : 'Intyg om närvaro'}</h3>
        <dl><dt>Patient</dt><dd>{p.name}, född {p.birth}</dd>
          {sick ? <><dt>Diagnos</dt><dd>{sick.dx} ({sick.icd})</dd><dt>Arbete</dt><dd>{sick.work}</dd><dt>Begränsning</dt><dd>{sick.limits}</dd><dt>Period</dt><dd><ul>{sick.periods.map((q) => <li key={q.from}>{fDate(q.from)} till {fDate(q.to)}, {q.degree} procent</li>)}</ul></dd></>
            : <><dt>Besök</dt><dd>{treatment(visit.treatmentId).name}</dd><dt>Tid</dt><dd>{fDate(visit.date)}, kl. {hm(visit.start)}–{hm(visit.start + visit.len)}</dd></>}
          <dt>Utfärdat</dt><dd>{fDate(!sick ? visit.date : sick.periods[0].from < TODAY ? sick.periods[0].from : TODAY)}</dd></dl>
        <p className="sign"><i>{by?.name}</i>{by?.name}, {by && ROLES[by.role].toLowerCase()}</p>
        <p className="fake">Exempel från en designmockup. Gäller inte som intyg.</p></article>
    </Dialog>
  )
}
