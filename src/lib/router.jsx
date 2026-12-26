import { useEffect, useState } from 'react'

const read = () => {
  const [path, q = ''] = location.hash.replace(/^#/, '').split('?')
  return { path: path || '/', parts: path.split('/').filter(Boolean), q: Object.fromEntries(new URLSearchParams(q)) }
}
export function useRoute() {
  const [r, set] = useState(read)
  useEffect(() => {
    const on = () => {
      set(read())
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return r
}
export const go = (path) => { location.hash = path }
