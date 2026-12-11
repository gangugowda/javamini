import { categoryMeta } from '../utils/categories'

export default function CategoryBadge({ value, label, size = 'md' }) {
  const meta = categoryMeta(value)
  const Icon = meta.icon
  return (
    <span className={`category-badge tone-${meta.tone} badge-${size}`}>
      <Icon size={13} />
      <span>{label || meta.label}</span>
    </span>
  )
}
