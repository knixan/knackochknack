import { useEffect, useState } from 'react'
import { MoreHorizontal, X } from 'lucide-react'
import { Logo } from './Spine.jsx'

export function Shell({ kind, sub, nav, base, page, top, foot, children }) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [page])
  const item = (short) => ([p, t, Icon, n, s]) => (
    <a key={p} href={`#/${base}${p ? `/${p}` : ''}`} aria-current={page === p ? 'page' : undefined}><Icon size={19} /><span>{(short && s) || t}</span>{n > 0 && <em>{n}</em>}</a>
  )
  return (
    <div className={`shell ${kind}`}>
      <aside className={open ? 'open' : ''}>
        <div className="side-top"><a href={`#/${base}`} aria-label={`${sub}, start`}><Logo sub={sub} /></a><button className="icon-btn side-x" onClick={() => setOpen(false)} aria-label="Stäng menyn"><X /></button></div>
        <nav aria-label={sub}>{nav.map(item(false))}</nav>
        <div className="side-foot">{foot}</div>
      </aside>
      <div className="main"><div className="topbar">{top}</div><main>{children}</main></div>
      <nav className="tabbar" aria-label="Snabbmeny">{nav.slice(0, 4).map(item(true))}<button aria-expanded={open} onClick={() => setOpen(true)}><MoreHorizontal size={19} /><span>Mer</span></button></nav>
    </div>
  )
}
export const Head = ({ title, text, children }) => (
  <div className="phead"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{children && <div className="row">{children}</div>}</div>
)
