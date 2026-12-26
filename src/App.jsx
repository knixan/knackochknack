import { useEffect } from 'react'
import { useRoute } from './lib/router.jsx'
import Site from './site/Site.jsx'
import Admin from './admin/Admin.jsx'
import Super from './super/Super.jsx'

export default function App() {
  const r = useRoute()
  const zone = r.parts[0]
  useEffect(() => {
    document.title = zone === 'admin' ? 'Journalsystem, Knak & Knäck' : zone === 'super' ? 'Superadmin, Knak & Knäck' : 'Knak & Knäck, privat kiropraktik'
  }, [zone])
  if (zone === 'admin') return <Admin r={r} />
  if (zone === 'super') return <Super r={r} />
  return <Site r={r} />
}
