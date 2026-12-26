import { useMemo } from 'react'
import { seg } from '../data/clinic.js'

// En ryggrad från sidan: 7 halskotor, 12 bröstkotor, 5 ländkotor och korsben.
// Används både på sajten (välj var det gör ont) och i journalen (markera nivå).
const LEVELS = [
  ...Array.from({ length: 7 }, (_, i) => `C${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `L${i + 1}`),
]
const H = [...Array(7).fill(13.5), ...Array.from({ length: 12 }, (_, i) => 17.5 + i * 0.75), 28, 29.5, 31, 32, 32]
const xAt = (y) => {
  if (y < 126) return 118 - 15 * Math.sin((Math.PI * y) / 126)
  if (y < 412) return 118 + 32 * Math.sin((Math.PI * (y - 126)) / 286)
  return 118 - 25 * Math.sin((Math.PI * (y - 412)) / 190)
}
function build() {
  let y = 14
  return LEVELS.map((id, i) => {
    const h = H[i]
    const cy = y + h / 2
    y += h + 3.4
    const t = i / 23
    const w = 25 + t * 27
    const rot = (Math.atan2(xAt(cy + 4) - xAt(cy - 4), 8) * -180) / Math.PI
    const type = id[0]
    const proc = type === 'C' ? 15 + i * 1.6 : type === 'T' ? 30 : 27
    const drop = type === 'C' ? 5 : type === 'T' ? 17 : 5
    return { id, cy, cx: xAt(cy), w, h, rot, type, proc, drop }
  })
}

export function Spine({ active, marked = [], onRegion, onLevel, label = 'Ryggrad från sidan' }) {
  const v = useMemo(build, [])
  const cls = (id, type) => `vert ${active === type ? 'on' : ''} ${marked.includes(id) ? 'mark' : ''}`
  const act = onLevel || onRegion
  const click = (id, type) => (onLevel ? onLevel(id) : onRegion?.(type))
  const lastV = v[v.length - 1]
  const sy = lastV.cy + lastV.h / 2 + 4
  const sx = xAt(sy)
  return (
    <svg className={`spine ${act ? 'live' : ''}`} viewBox="40 0 190 706" role={act ? 'group' : 'img'} aria-label={label}>
      {v.map((b) => {
        const x = -b.w / 2
        const r = b.w / 2
        return (
          <g key={b.id} className={cls(b.id, b.type)} transform={`translate(${b.cx} ${b.cy}) rotate(${b.rot})`} onClick={() => click(b.id, b.type)}
            {...(onLevel && { role: 'button', tabIndex: 0, 'aria-pressed': marked.includes(b.id), 'aria-label': seg(b.id), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onLevel(b.id)) })}>
            <title>{seg(b.id)}</title>
            <rect className="hit" x={x - 14} y={-b.h / 2 - 2} width={b.w + b.proc + 34} height={b.h + 4} />
            <path className="proc" d={`M${r - 3} ${-b.h * 0.3}q${b.proc * 0.5} ${-1} ${b.proc} ${b.drop}q5 3 3 ${6 + b.h * 0.12}q-3 3 -8 1q${-b.proc * 0.5} ${-b.drop * 0.5} ${-b.proc + 2} ${-2}z`} />
            <path className="body" d={`M${x + 4} ${-b.h / 2}Q0 ${-b.h / 2 + 2.2} ${r - 4} ${-b.h / 2}q4 0 3.6 4Q${r - 2.4} 0 ${r - 0.4} ${b.h / 2 - 4}q.4 4 -3.6 4Q0 ${b.h / 2 - 2.2} ${x + 4} ${b.h / 2}q-4 0 -3.6 -4Q${x + 2.4} 0 ${x + 0.4} ${-b.h / 2 + 4}q-.4 -4 3.6 -4z`} />
            <path className="lit" d={`M${x + 5} ${-b.h / 2 + 3}Q${x + 6} 0 ${x + 5} ${b.h / 2 - 3}`} />
          </g>
        )
      })}
      <g className={cls('S', 'S')} transform={`translate(${sx} ${sy})`} onClick={() => click('S', 'S')}
        {...(onLevel && { role: 'button', tabIndex: 0, 'aria-pressed': marked.includes('S'), 'aria-label': 'Korsben', onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onLevel('S')) })}>
        <title>Korsben</title>
        <path className="body" d="M-25 2Q0 -3 27 -4c8 0 13 6 19 16 12 20 14 40 4 60-3 7-8 9-11 4-9-24-28-46-58-60-10-4-12-14-6-18z" />
        <path className="lit" d="M-14 14c26 9 46 28 56 50M8 9c16 6 28 17 35 31" />
      </g>
    </svg>
  )
}

export function Logo({ sub }) {
  return (
    <span className="logo">
      <svg viewBox="0 0 26 32" aria-hidden="true">
        <rect x="6" y="1" width="12" height="5.6" rx="2.4" transform="rotate(-9 12 4)" /><rect x="9" y="8.6" width="12.6" height="5.8" rx="2.4" transform="rotate(5 15 11)" />
        <rect x="7.4" y="16.6" width="13.4" height="6" rx="2.4" transform="rotate(11 14 19)" /><rect x="3" y="24.4" width="14" height="6.2" rx="2.4" transform="rotate(3 10 27)" />
      </svg>
      <span>Knak &amp; Knäck{sub && <small>{sub}</small>}</span>
    </span>
  )
}
