import { useEffect, useRef, useState } from 'react'
import { TODAY, diffDays, fShort } from '../lib/dates.js'

export function PainChart({ notes, extra }) {
  const ref = useRef(null)
  const [w, setW] = useState(320)
  const [hi, setHi] = useState(null)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  const d = notes.filter((n) => typeof n.pain === 'number').map((n) => ({ date: n.date, v: n.pain })).reverse()
  if (extra !== undefined) d.push({ date: TODAY, v: extra })
  const h = 130
  const span = d.length > 1 ? diffDays(d[0].date, d[d.length - 1].date) || 1 : 1
  const x = (p) => 26 + (d.length > 1 ? (diffDays(d[0].date, p.date) / span) * (w - 50) : (w - 50) / 2)
  const y = (v) => 14 + (1 - v / 10) * (h - 42)
  return (
    <div className="painchart" ref={ref}>
      <h3>Smärtskattning, 0 till 10</h3>
      {d.length < 2 ? <p className="empty">Diagrammet visas efter två skattningar.</p> : (
        <svg width={w} height={h} role="img" aria-label={`Smärta per besök: ${d.map((p) => `${fShort(p.date)} ${p.v}`).join(', ')}`} onMouseLeave={() => setHi(null)}>
          {[0, 5, 10].map((g) => <g key={g}><line x1="22" x2={w} y1={y(g)} y2={y(g)} /><text x="14" y={y(g) + 4} textAnchor="end">{g}</text></g>)}
          <path d={d.map((p, i) => `${i ? 'L' : 'M'}${x(p)} ${y(p.v)}`).join('')} />
          {d.map((p, i) => {
            const show = hi === i || (hi === null && (i === 0 || i === d.length - 1))
            return (
              <g key={i} onMouseEnter={() => setHi(i)}><circle className="hit" cx={x(p)} cy={y(p.v)} r="16" /><circle cx={x(p)} cy={y(p.v)} r="4.5" />
                {show && <><text className="val" x={x(p)} y={y(p.v) - 10} textAnchor="middle">{p.v}</text><text x={Math.min(Math.max(x(p), 40), w - 24)} y={h - 4} textAnchor="middle">{fShort(p.date)}</text></>}</g>
            )
          })}
        </svg>
      )}
    </div>
  )
}
