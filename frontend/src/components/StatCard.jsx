import { ArrowUpRight } from 'lucide-react'

export default function StatCard({ icon: Icon, label, value, hint, tone = 'indigo', loading = false }) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <div className="stat-card-top">
        <span className="stat-icon">
          <Icon size={21} />
        </span>
        <span className="stat-spark">
          <ArrowUpRight size={15} />
        </span>
      </div>
      {loading ? (
        <span className="skeleton skeleton-stat" />
      ) : (
        <strong className="stat-value">{value}</strong>
      )}
      <span className="stat-label">{label}</span>
      {hint ? <span className="stat-hint">{hint}</span> : null}
      <span className="stat-glow" aria-hidden="true" />
    </article>
  )
}
