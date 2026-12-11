import { MapPin, SearchX, Users, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EmptyState({
  icon = 'contacts',
  title,
  message,
  actionLabel,
  actionTo,
  onAction,
  compact = false,
}) {
  const icons = { contacts: Users, search: SearchX, add: UserPlus, map: MapPin }
  const Icon = icons[icon] || Users

  return (
    <div className={`empty-state ${compact ? 'compact' : ''}`}>
      <span className="empty-icon">
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {actionLabel && actionTo ? (
        <Link className="btn btn-primary btn-sm" to={actionTo}>
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onAction ? (
        <button type="button" className="btn btn-primary btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}
