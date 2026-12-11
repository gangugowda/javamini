import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Clock3,
  Database,
  Download,
  FolderKanban,
  GraduationCap,
  Heart,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  UsersRound,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import { useToast } from '../components/ToastProvider'
import StatCard from '../components/StatCard'
import Avatar from '../components/Avatar'
import { Skeleton } from '../components/Loaders'
import { CATEGORY_OPTIONS } from '../utils/categories'
import {
  downloadBlob,
  filenameFromDisposition,
  formatDate,
  greeting,
  pluralize,
  relativeTime,
} from '../utils/format'

function RecentPanel({ title, subtitle, icon: Icon, contacts, loading, emptyMessage, viewTo, viewLabel = 'View all' }) {
  return (
    <section className="card recent-panel">
      <header className="card-heading">
        <div className="card-heading-icon">
          <Icon size={18} />
        </div>
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {viewTo ? (
          <Link to={viewTo} className="text-link">
            {viewLabel} <ArrowRight size={14} />
          </Link>
        ) : null}
      </header>

      <div className="recent-list">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <div className="recent-item" key={index}>
                <Skeleton width={42} height={42} radius={14} />
                <div className="recent-meta">
                  <Skeleton width="45%" height={14} />
                  <Skeleton width="65%" height={12} />
                </div>
              </div>
            ))
          : contacts.length === 0
            ? (
                <div className="recent-empty">
                  <Clock3 size={20} />
                  <p>{emptyMessage}</p>
                </div>
              )
            : contacts.map((contact) => (
                <Link to={`/contacts/${contact.id}`} className="recent-item" key={contact.id}>
                  <Avatar name={contact.name} size="md" />
                  <div className="recent-meta">
                    <strong>{contact.name}</strong>
                    <span>
                      {contact.categoryLabel} · {relativeTime(title === 'Recently updated' ? contact.updatedAt : contact.createdAt)}
                    </span>
                  </div>
                  <span className="recent-id">#{contact.id}</span>
                </Link>
              ))}
      </div>
    </section>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [exporting, setExporting] = useState(false)

  const loadStats = () => {
    setLoading(true)
    setError('')
    contactApi
      .dashboard()
      .then((data) => setStats(data))
      .catch((apiError) => setError(getApiError(apiError).message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadStats()
  }, [])

  const total = stats?.totalContacts ?? 0
  const count = (category) => stats?.categoryCounts?.[category] ?? 0
  const percentage = (category) => (total ? Math.round((count(category) / total) * 100) : 0)

  const handleSearch = (event) => {
    event.preventDefault()
    const value = query.trim()
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/search')
  }

  const handleExport = async () => {
    if (!total) {
      pushToast({
        type: 'info',
        title: 'Nothing to export',
        message: 'Add at least one contact before creating a vCard backup.',
      })
      return
    }
    setExporting(true)
    try {
      const response = await contactApi.exportAll()
      const filename = filenameFromDisposition(
        response.headers['content-disposition'],
        'contacts.vcf',
      )
      downloadBlob(response.data, filename)
      pushToast({ type: 'success', title: 'vCard backup exported', message: filename })
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Export failed', message: getApiError(apiError).message })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="page dashboard-page">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <Sparkles size={14} />
            {greeting()} · Your address book is ready
          </span>
          <h1>
            Every important person,
            <br />
            <span>beautifully organized.</span>
          </h1>
          <p>
            Search, update and organize your contacts in one secure place — powered by a real
            Java backend and MySQL database.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-light" to="/contacts/new">
              <Plus size={17} /> Quick add contact
            </Link>
            <button type="button" className="btn btn-hero-ghost" onClick={handleExport} disabled={exporting}>
              <Download size={17} /> {exporting ? 'Exporting…' : 'Export vCards'}
            </button>
          </div>
          <form className="hero-search" onSubmit={handleSearch}>
            <Search size={18} />
            <input
              type="search"
              placeholder="Search by name, mobile number or email…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search all contacts"
            />
            <button type="submit">Search</button>
          </form>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-avatar-card main">
            <div className="hero-avatar-cluster">
              {(stats?.recentlyAdded?.length ? stats.recentlyAdded.slice(0, 3) : []).map(
                (contact) => <Avatar key={contact.id} name={contact.name} size="lg" />,
              )}
              {!stats?.recentlyAdded?.length && !loading ? (
                <Avatar name="New Contact" size="lg" />
              ) : null}
            </div>
            <strong>{total ? `${total} ${pluralize(total, 'contact')}` : 'Start your address book'}</strong>
            <span>{total ? 'Safe in your MySQL database' : 'Add your first contact today'}</span>
            <div className="hero-mini-stats">
              <div>
                <b>{count('FAMILY')}</b>
                <small>Family</small>
              </div>
              <div>
                <b>{count('FRIENDS')}</b>
                <small>Friends</small>
              </div>
              <div>
                <b>{count('COLLEGE')}</b>
                <small>College</small>
              </div>
            </div>
          </div>
          <span className="floating-chip chip-top">
            <Database size={14} /> MySQL connected
          </span>
          <span className="floating-chip chip-bottom">
            <Sparkles size={14} /> Duplicate-safe
          </span>
        </div>
      </section>

      {error ? (
        <div className="api-error-banner">
          <span className="api-error-icon">
            <AlertTriangle size={20} />
          </span>
          <div>
            <strong>Dashboard data could not be loaded</strong>
            <p>{error}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadStats}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      ) : null}

      <section className="stats-grid">
        <StatCard
          icon={Users}
          label="Total contacts"
          value={total}
          hint="Across all 6 categories"
          tone="indigo"
          loading={loading}
        />
        <StatCard
          icon={Heart}
          label="Family contacts"
          value={count('FAMILY')}
          hint={`${percentage('FAMILY')}% of your address book`}
          tone="rose"
          loading={loading}
        />
        <StatCard
          icon={UsersRound}
          label="Friends"
          value={count('FRIENDS')}
          hint={`${percentage('FRIENDS')}% of your address book`}
          tone="amber"
          loading={loading}
        />
        <StatCard
          icon={GraduationCap}
          label="College contacts"
          value={count('COLLEGE')}
          hint={`${percentage('COLLEGE')}% of your address book`}
          tone="blue"
          loading={loading}
        />
      </section>

      <div className="dashboard-middle">
        <section className="card distribution-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <FolderKanban size={18} />
            </div>
            <div>
              <h2>Category overview</h2>
              <p>Live distribution of your contact book.</p>
            </div>
            <Link to="/categories" className="text-link">
              Manage <ArrowRight size={14} />
            </Link>
          </header>

          <div className="distribution-list">
            {CATEGORY_OPTIONS.map((category) => {
              const Icon = category.icon
              const categoryCount = count(category.value)
              const percent = percentage(category.value)
              return (
                <Link
                  to={`/categories?category=${category.value}`}
                  className="distribution-row"
                  key={category.value}
                >
                  <span className={`distribution-icon tone-${category.tone}`}>
                    <Icon size={16} />
                  </span>
                  <div className="distribution-copy">
                    <div className="distribution-label">
                      <strong>{category.label}</strong>
                      <span>{categoryCount}</span>
                    </div>
                    <div className="progress">
                      <span
                        className={`progress-fill tone-${category.tone}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                  <span className="distribution-percent">{percent}%</span>
                </Link>
              )
            })}
          </div>
        </section>

        <section className="card quick-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <h2>Quick actions</h2>
              <p>Jump straight into common tasks.</p>
            </div>
          </header>

          <div className="quick-action-list">
            <Link to="/contacts/new" className="quick-action">
              <span className="quick-action-icon tone-indigo">
                <Plus size={18} />
              </span>
              <span>
                <strong>Add a new contact</strong>
                <small>Save a name, number and email</small>
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/search" className="quick-action">
              <span className="quick-action-icon tone-blue">
                <Search size={18} />
              </span>
              <span>
                <strong>Search your contacts</strong>
                <small>Partial, case-insensitive matching</small>
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/categories" className="quick-action">
              <span className="quick-action-icon tone-violet">
                <FolderKanban size={18} />
              </span>
              <span>
                <strong>Browse categories</strong>
                <small>Family, friends, college and more</small>
              </span>
              <ArrowRight size={16} />
            </Link>
            <button type="button" className="quick-action" onClick={handleExport} disabled={exporting}>
              <span className="quick-action-icon tone-teal">
                <Download size={18} />
              </span>
              <span>
                <strong>Export contact backup</strong>
                <small>Download a standard .vcf file</small>
              </span>
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="quick-footer">
            <span className="status-dot" />
            <span>All statistics are calculated live from MySQL.</span>
          </div>
        </section>
      </div>

      <div className="recent-grid">
        <RecentPanel
          title="Recently added"
          subtitle="The newest entries in your address book."
          icon={Clock3}
          contacts={stats?.recentlyAdded || []}
          loading={loading}
          emptyMessage="No contacts yet. Add your first contact to see it here."
          viewTo="/recently-added"
        />
        <RecentPanel
          title="Recently updated"
          subtitle="Contacts you have edited recently."
          icon={PencilLine}
          contacts={stats?.recentlyUpdated || []}
          loading={loading}
          emptyMessage="No edits yet. Updated contacts will appear here."
          viewTo="/contacts"
          viewLabel="All contacts"
        />
      </div>

      <section className="dashboard-footnote">
        <div className="footnote-copy">
          <Database size={18} />
          <div>
            <strong>Your data lives in MySQL, not your browser.</strong>
            <p>
              Every contact is stored through Spring Data JPA and remains available after
              restarting the application.
            </p>
          </div>
        </div>
        <span className="footnote-date">Updated {formatDate(new Date().toISOString(), true)}</span>
      </section>
    </div>
  )
}
