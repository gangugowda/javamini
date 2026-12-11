import { Loader2 } from 'lucide-react'

export function Spinner({ size = 18 }) {
  return <Loader2 className="spinner" size={size} aria-hidden="true" />
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <Spinner size={26} />
      <span>{label}</span>
    </div>
  )
}

export function Skeleton({ height = 16, width = '100%', radius = 8, className = '' }) {
  return (
    <span
      className={`skeleton ${className}`}
      style={{ height, width, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="table-skeleton" aria-label="Loading contacts">
      {Array.from({ length: rows }).map((_, index) => (
        <div className="table-skeleton-row" key={index}>
          <Skeleton width={52} height={24} radius={99} />
          <Skeleton width="28%" height={18} />
          <Skeleton width="18%" height={16} />
          <Skeleton width="24%" height={16} />
          <Skeleton width={82} height={24} radius={99} />
          <Skeleton width={92} height={30} radius={9} />
        </div>
      ))}
    </div>
  )
}
