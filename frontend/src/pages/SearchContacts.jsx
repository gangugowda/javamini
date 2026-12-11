import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import { useToast } from '../components/ToastProvider'
import ContactTable from '../components/ContactTable'
import Pagination from '../components/Pagination'
import ConfirmDialog from '../components/ConfirmDialog'
import { CATEGORY_OPTIONS } from '../utils/categories'
import { downloadBlob, filenameFromDisposition } from '../utils/format'

const PAGE_SIZE = 10

export default function SearchContacts() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [searchParams] = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [page, setPage] = useState(0)
  const [sortBy, setSortBy] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const activeQuery = debouncedQuery.trim()
  const hasSearch = Boolean(activeQuery || category)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!activeQuery && !category) {
      setData(null)
      setLoading(false)
      setError('')
      return undefined
    }

    let active = true
    setLoading(true)
    setError('')
    contactApi
      .search({
        q: activeQuery,
        category: category || undefined,
        page,
        size: PAGE_SIZE,
        sortBy,
        sortDir,
      })
      .then((response) => {
        if (active) setData(response)
      })
      .catch((apiError) => {
        if (active) setError(getApiError(apiError).message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [activeQuery, category, page, sortBy, sortDir, refreshKey])

  const clearSearch = () => {
    setQuery('')
    setDebouncedQuery('')
    setCategory('')
    setPage(0)
    setData(null)
  }

  const handleSort = (field) => {
    setPage(0)
    if (sortBy === field) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortDir(field === 'name' ? 'asc' : 'desc')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await contactApi.remove(deleteTarget.id)
      pushToast({
        type: 'success',
        title: 'Contact deleted',
        message: `${deleteTarget.name} was removed.`,
      })
      if (data?.content?.length === 1 && page > 0) setPage(page - 1)
      setDeleteTarget(null)
      setRefreshKey((key) => key + 1)
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Delete failed', message: getApiError(apiError).message })
    } finally {
      setDeleting(false)
    }
  }

  const handleExport = async (contact) => {
    try {
      const response = await contactApi.exportOne(contact.id)
      const filename = filenameFromDisposition(
        response.headers['content-disposition'],
        `contact-${contact.id}.vcf`,
      )
      downloadBlob(response.data, filename)
      pushToast({ type: 'success', title: 'vCard exported', message: contact.name })
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Export failed', message: getApiError(apiError).message })
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <span className="eyebrow">
            <Search size={14} /> Find anyone, instantly
          </span>
          <h1 className="page-title">Search contacts</h1>
          <p className="page-subtitle">
            Partial and case-insensitive search across names, mobile numbers and email addresses.
          </p>
        </div>
      </header>

      <section className="search-hero">
        <div className="search-hero-copy">
          <span className="hero-kicker">
            <Sparkles size={14} /> Live search
          </span>
          <h2>Who are you looking for?</h2>
          <p>Type a name, a few digits of a mobile number, or part of an email address.</p>
        </div>

        <form
          className="big-search"
          onSubmit={(event) => {
            event.preventDefault()
            setDebouncedQuery(query)
            setPage(0)
          }}
        >
          <Search size={21} />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(0)
            }}
            placeholder="Search by name, mobile number or email…"
            aria-label="Search contacts"
            autoFocus
          />
          {query ? (
            <button
              type="button"
              className="clear-input"
              onClick={() => {
                setQuery('')
                setDebouncedQuery('')
                setPage(0)
              }}
              aria-label="Clear search"
            >
              <X size={19} />
            </button>
          ) : null}
          <button type="submit" className="btn btn-light">
            Search
          </button>
        </form>

        <div className="search-chips">
          <button
            type="button"
            className={`filter-chip ${category === '' ? 'active' : ''}`}
            onClick={() => {
              setCategory('')
              setPage(0)
            }}
          >
            All categories
          </button>
          {CATEGORY_OPTIONS.map((option) => {
            const Icon = option.icon
            return (
              <button
                type="button"
                key={option.value}
                className={`filter-chip ${category === option.value ? 'active' : ''}`}
                onClick={() => {
                  setCategory(option.value)
                  setPage(0)
                }}
              >
                <Icon size={14} />
                {option.label}
              </button>
            )
          })}
        </div>
      </section>

      {!hasSearch ? (
        <section className="card search-idle">
          <span className="search-idle-icon">
            <Users size={28} />
          </span>
          <h2>Start typing to search your address book</h2>
          <p>Results appear automatically after a moment, without reloading the page.</p>
          <div className="search-tips">
            <div>
              <span className="tone-blue">
                <UserRound size={17} />
              </span>
              <strong>By name</strong>
              <small>“aarav” finds Aarav Sharma</small>
            </div>
            <div>
              <span className="tone-teal">
                <Phone size={17} />
              </span>
              <strong>By mobile</strong>
              <small>“4321” matches 9876543210</small>
            </div>
            <div>
              <span className="tone-violet">
                <Mail size={17} />
              </span>
              <strong>By email</strong>
              <small>“@gmail” matches Gmail addresses</small>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className="search-results-head">
            <div>
              <h2>
                {loading
                  ? 'Searching…'
                  : `${data?.totalElements ?? 0} ${data?.totalElements === 1 ? 'result' : 'results'} found`}
              </h2>
              <p>
                {activeQuery ? (
                  <>
                    for <strong>“{activeQuery}”</strong>
                  </>
                ) : (
                  'matching the selected category'
                )}
                {category
                  ? ` in ${CATEGORY_OPTIONS.find((option) => option.value === category)?.label}`
                  : ''}
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={clearSearch}>
              <X size={15} /> Clear search
            </button>
          </div>

          {error ? (
            <div className="api-error-banner">
              <span className="api-error-icon">
                <AlertTriangle size={20} />
              </span>
              <div>
                <strong>Search failed</strong>
                <p>{error}</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRefreshKey((key) => key + 1)}>
                <RefreshCw size={15} /> Retry
              </button>
            </div>
          ) : null}

          <ContactTable
            contacts={data?.content || []}
            loading={loading}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={handleSort}
            onView={(contact) => navigate(`/contacts/${contact.id}`)}
            onEdit={(contact) => navigate(`/contacts/${contact.id}/edit`)}
            onDelete={(contact) => setDeleteTarget(contact)}
            onExport={handleExport}
            emptyTitle="No matching contacts"
            emptyMessage="Try a shorter keyword, a different category, or check the spelling."
            emptyActionLabel="Clear search"
            emptyAction={clearSearch}
          />

          {data && data.totalElements > 0 ? (
            <div className="card pagination-card">
              <Pagination
                page={data.page}
                size={data.size}
                totalElements={data.totalElements}
                totalPages={data.totalPages}
                onPageChange={setPage}
              />
            </div>
          ) : null}
        </>
      )}

      {deleteTarget ? (
        <ConfirmDialog
          contact={deleteTarget}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  )
}
