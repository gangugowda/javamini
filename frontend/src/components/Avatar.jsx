import { useMemo } from 'react'
import { initials } from '../utils/format'

const PALETTES = [
  ['#4f46e5', '#7c3aed'],
  ['#0ea5e9', '#2563eb'],
  ['#ec4899', '#db2777'],
  ['#14b8a6', '#0d9488'],
  ['#f59e0b', '#ea580c'],
  ['#8b5cf6', '#6d28d9'],
]

function hashName(name = '') {
  let hash = 0
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 997
  }
  return hash
}

export default function Avatar({ name, size = 'md', className = '' }) {
  const palette = useMemo(() => PALETTES[hashName(name) % PALETTES.length], [name])
  return (
    <span
      className={`avatar avatar-${size} ${className}`}
      style={{ backgroundImage: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}
