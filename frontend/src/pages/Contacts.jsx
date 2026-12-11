import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Download,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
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

const PAGE_SIZE = 8

const SORT_OPTIONS = [
  { value: 'createdAt-desc', label: 'Newest first' },
  { value: 'createdAt-asc', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name A → Z' },
  { value: 'name-desc', label: 'Name Z → A' },
  { value: 'id-asc', label: 'Contact ID ascending' },
  { value: 'id-desc', label: 'Contact ID descending' },
]

export default function Contacts() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [searchParams] = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 350)
    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    contactApi
      .list({
        q: debouncedQuery.trim() || undefined,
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
  }, [debouncedQuery, category, page, sortBy, sortDir, refreshKey])

  const updateQuery = (value) => {
    setQuery(value)
    setPage(0)
  }

  const updateCategory = (value) => {
    setCategory(value)
    setPage(0)
  }

  const updateSort = (value) => {
    const [nextSortBy, nextSortDir] = value.split('-')
    setSortBy(nextSortBy)
    setSortDir(nextSortDir)
    setPage(0)
  }

  const handleHeaderSort = (field) => {
    setPage(0)
    if (sortBy === field) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(field)
      setSortDir(field === 'name' ? 'asc' : 'desc')
    }
  }

  const clearFilters = () => {
    setQuery('')
    setDebouncedQuery('')
    setCategory('')
    setPage(0)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await contactApi.remove(deleteTarget.id)
      pushToast({
        type: 'success',
        title: 'Contact deleted',
        message: `${deleteTarget.name} has been removed from your address book.`,
      })
      if (data?.content?.length === 1 && page > 0) setPage(page - 1)
      setDeleteTarget(null)
      setRefreshKey((key) => key + 1)
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Could not delete contact', message: getApiError(apiError).message })
    } finally {
      setDeleting(false)
    }
  }

  const handleExportOne = async (contact) => {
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

  const handleExportAll = async () => {
    if (!data?.totalElements) {
      pushToast({ type: 'info', title: 'Nothing to export', message: 'There are no contacts to export.' })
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
      pushToast({ type: 'success', title: 'Backup exported', message: filename })
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Export failed', message: getApiError(apiError).message })
    } finally {
      setExporting(false)
    }
  }

  const sortValue = `${sortBy}-${sortDir}`
  const hasFilters = Boolean(debouncedQuery.trim() || category)
  const total = data?.totalElements ?? 0

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <span className="eyebrow">
            <Users size={14} /> Address book
          </span>
          <h1 className="page-title">All contacts</h1>
          <p className="page-subtitle">
            Browse, sort and manage every saved record. All data is loaded live from MySQL.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportAll}
            disabled={exporting || !total}
          >
            <Download size={16} /> {exporting ? 'Exporting…' : 'Export all'}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/contacts/new')}>
            <Plus size={17} /> Add contact
          </button>
        </div>
      </header>

      <section className="card contacts-toolbar-card">
        <div className="table-toolbar">
          <div className="search-box grow">
            <Search size={17} />
            <input
              type="search"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder="Search name, mobile number or email…"
              aria-label="Search contacts"
            />
            {query ? (
              <button type="button" className="clear-input" onClick={() => updateQuery('')} aria-label="Clear search">
                <X size={15} />
              </button>
            ) : null}
          </div>

          <label className="select-wrap">
            <SlidersHorizontal size={16} />
            <select
              value={category}
              onChange={(event) => updateCategory(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="select-wrap">
            <select value={sortValue} onChange={(event) => updateSort(event.target.value)} aria-label="Sort contacts">
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="icon-btn bordered"
            onClick={() => setRefreshKey((key) => key + 1)}
            title="Refresh list"
            aria-label="Refresh contacts"
          >
            <RefreshCw size={17} className={loading ? 'spin' : ''} />
          </button>
        </div>

        <div className="toolbar-summary">
          <span>
            <strong>{total}</strong> {total === 1 ? 'contact' : 'contacts'}
            {debouncedQuery.trim() ? ` matching “${debouncedQuery.trim()}”` : ''}
            {category ? ` in ${CATEGORY_OPTIONS.find((option) => option.value === category)?.label}` : ''}
          </span>
          {hasFilters ? (
            <button type="button" className="text-button" onClick={clearFilters}>
              Clear filters
            </button>
          ) : (
            <span className="toolbar-hint">Tip: click Name or ID to sort.</span>
          )}
        </div>
      </section>

      {error ? (
        <div className="api-error-banner">
          <span className="api-error-icon">
            <AlertTriangle size={20} />
          </span>
          <div>
            <strong>Could not load contacts</strong>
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
        onSort={handleHeaderSort}
        onView={(contact) => navigate(`/contacts/${contact.id}`)}
        onEdit={(contact) => navigate(`/contacts/${contact.id}/edit`)}
        onDelete={(contact) => setDeleteTarget(contact)}
        onExport={handleExportOne}
        emptyTitle={hasFilters ? 'No matching contacts' : 'Your address book is empty'}
        emptyMessage={
          hasFilters
            ? 'Try a different keyword or category, or clear the filters to see all contacts.'
            : 'Add your first contact to start building your address book.'
        }
        emptyActionLabel={hasFilters ? 'Clear filters' : 'Add your first contact'}
        emptyActionTo={hasFilters ? undefined : '/contacts/new'}
        emptyAction={hasFilters ? clearFilters : undefined}
      />

      {data && total > 0 ? (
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
