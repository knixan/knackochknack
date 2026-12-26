import { ArrowRight } from 'lucide-react'
import { TREATMENTS, ROLES, kr } from '../data/clinic.js'
import { Photo } from '../ui/Photo.jsx'
import { bookUrl } from './Home.jsx'

const MORE = {
  nybesok: ['Du som inte har varit hos oss förut', 'Du som har ett nytt besvär'],
  aterbesok: ['Du som har en pågående plan', 'Du som vill hålla ryggen i schack'],
  akut: ['Ryggskott eller nackspärr de senaste dagarna', 'Du som inte kan vänta till nästa vecka'],
  naprapati: ['Överbelastning från idrott eller arbete', 'Axlar, armbågar, höfter och knän'],
  rehab: ['Återgång efter ryggskott eller diskbråck', 'Du som vill träna med stöd'],
  lakare: ['Behov av remiss till röntgen eller specialist', 'Sjukskrivning, läkarintyg och nedtrappning'],
}
export default function Treatments() {
  return (
    <>
      <section className="page-head"><div className="wrap"><h1>Behandlingar och priser</h1><p>Priserna gäller på alla mottagningar. Du betalar efter besöket med kort eller faktura.</p></div></section>
      <section className="band"><div className="wrap treats">
        {TREATMENTS.map((t) => (
          <article key={t.id}><Photo name={`behandling-${t.id}`} alt={t.name} />
            <div><h2>{t.name}</h2><p>{t.text}</p><h3>Passar för</h3><ul>{MORE[t.id].map((x) => <li key={x}>{x}</li>)}</ul>
              <p className="treat-foot"><b>{kr(t.price)}</b><span>{t.min} minuter med {ROLES[t.role].toLowerCase().replace('leg.', 'legitimerad')}</span></p>
              <a className="btn" href={`#${bookUrl({ b: t.id })}`}>Boka {t.short.toLowerCase()} <ArrowRight size={17} /></a></div></article>
        ))}
      </div></section>
      <section className="plan"><div className="wrap"><div><h2>Årsplan för dig som vill förebygga</h2><p>Sex återbesök under tolv månader, företräde på väntelistan och en genomgång av din träning varje halvår.</p></div>
        <div><b>4 590 kr</b><span>per år, 765 kr per besök</span><a className="btn sage" href={`#${bookUrl({ b: 'aterbesok' })}`}>Boka första besöket</a></div></div></section>
    </>
  )
}
