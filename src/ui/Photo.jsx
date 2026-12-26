import { hash } from '../data/notes.js'

// Alla bilder i src/images hittas automatiskt via filnamnet.
const files = import.meta.glob('../images/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' })
const byName = Object.fromEntries(Object.entries(files).map(([p, url]) => [p.split('/').pop().replace(/\.\w+$/, ''), url]))

export function Photo({ name, alt, className = '', eager }) {
  const src = byName[name]
  if (src) return <img className={`photo ${className}`} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : 'auto'} />
  const portrait = name.startsWith('team-')
  return (
    <div className={`photo ph ph-${(hash(name) >> 4) % 4} ${className}`} role="img" aria-label={`Plats för bild: ${alt}`}>
      {portrait ? (
        <svg className="ph-person" viewBox="0 0 200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle cx="100" cy="98" r="40" /><path d="M18 250c4-62 38-92 82-92s78 30 82 92z" />
        </svg>
      ) : (
        <svg className="ph-back" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M-20 420C60 330 40 250 96 190S230 60 420 40v380z" />
          <path d="M120 420c10-70 40-120 96-160s120-70 204-76v236z" />
        </svg>
      )}
      <span className="ph-cap"><b>{name}.jpg</b><span>{alt}</span></span>
    </div>
  )
}

export function Avatar({ name, id, size = 36 }) {
  const src = id && byName[`team-${id}`]
  if (src) return <img className="avatar" src={src} alt="" style={{ width: size, height: size }} />
  const init = name.split(' ').map((w) => w[0]).slice(0, 2).join('')
  return <span className={`avatar av-${hash(name) % 4}`} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">{init}</span>
}
