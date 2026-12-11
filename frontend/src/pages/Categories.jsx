import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  FolderKanban,
  Layers3,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import { useToast } from '../components/ToastProvider'
import ContactTable from '../components/ContactTable'
import Pagination from '../components/Pagination'
import ConfirmDialog from '../components/ConfirmDialog'
import { CATEGORY_OPTIONS } from '../utils/categories'
import { downloadBlob, filenameFromDisposition } from '../utils/format'

const PAGE_SIZE = 8

export default function Categories() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedCategory = searchParams.get('category')
  const initialCategory = CATEGORY_OPTIONS.some((option) => option.value === requestedCategory)
    ? requestedCategory
    : 'ALL'
  const [activeCategory, setActiveCategory] = useState(initialCategory)
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const [page, setPage] = useState(0)
  const [sortBy, setSortBy] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    setCategoriesLoading(true)
    contactApi
      .categories()
      .then((response) => {
        if (active) {
          setCategories(response)
          setCategoriesError('')
        }
      })
      .catch((apiError) => {
        if (active) setCategoriesError(getApiError(apiError).message)
      })
      .finally(() => {
        if (active) setCategoriesLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    contactApi
      .list({
        category: activeCategory === 'ALL' ? undefined : activeCategory,
        page,
        size: PAGE_SIZE,
        sortBy,
        sortDir,
      })
      .then((response) => active && setData(response))
      .catch((apiError) => active && setError(getApiError(apiError).message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [activeCategory, page, sortBy, sortDir, refreshKey])

  const total = categories.reduce((sum, category) => sum + category.count, 0)
  const activeMeta = CATEGORY_OPTIONS.find((option) => option.value === activeCategory)
  const activeCount = categories.find((category) => category.category === activeCategory)?.count ?? total

  const selectCategory = (value) => {
    setActiveCategory(value)
    setPage(0)
    if (value === 'ALL') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ category: value }, { replace: true })
    }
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
      pushToast({ type: 'success', title: 'Contact deleted', message: `${deleteTarget.name} was removed.` })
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
            <FolderKanban size={14} /> Organize
          </span>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">
            Group contacts into six categories and filter the address book instantly.
          </p>
        </div>
        <div className="page-actions">
          <LinkButton onClick={() => selectCategory('ALL')} icon={Layers3} label="View all contacts" />
          <button type="button" className="btn btn-primary" onClick={() => navigate('/contacts/new')}>
            <Plus size={16} /> Add contact
          </button>
        </div>
      </header>

      {categoriesError ? (
        <div className="api-error-banner">
          <span className="api-error-icon">
            <AlertTriangle size={20} />
          </span>
          <div>
            <strong>Categories could not be loaded</strong>
            <p>{categoriesError}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRefreshKey((key) => key + 1)}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      ) : null}

      <section className="category-grid">
        <button
          type="button"
          className={`category-card all-card ${activeCategory === 'ALL' ? 'active' : ''}`}
          onClick={() => selectCategory('ALL')}
        >
          <span className="category-icon tone-indigo">
            <Layers3 size={21} />
          </span>
          <span className="category-card-copy">
            <strong>All categories</strong>
            <small>Every contact in your address book</small>
          </span>
          <span className="category-count">{categoriesLoading ? '—' : total}</span>
          <span className="category-open">
            View all <ArrowRight size={14} />
          </span>
        </button>

        {CATEGORY_OPTIONS.map((option) => {
          const Icon = option.icon
          const summary = categories.find((category) => category.category === option.value)
          const count = summary?.count ?? 0
          const percent = total ? Math.round((count / total) * 100) : 0
          return (
            <button
              type="button"
              key={option.value}
              className={`category-card tone-${option.tone} ${activeCategory === option.value ? 'active' : ''}`}
              onClick={() => selectCategory(option.value)}
            >
              <span className={`category-icon tone-${option.tone}`}>
                <Icon size={21} />
              </span>
              <span className="category-card-copy">
                <strong>{option.label}</strong>
                <small>{summary?.description || option.description}</small>
              </span>
              <span className="category-count">{categoriesLoading ? '—' : count}</span>
              <span className="category-progress">
                <span style={{ width: `${percent}%` }} className={`tone-${option.tone}`} />
              </span>
              <span className="category-open">
                {percent}% of contacts <ArrowRight size={14} />
              </span>
            </button>
          )
        })}
      </section>

      <section className="category-contacts">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              <Users size={14} /> {activeCategory === 'ALL' ? 'All contacts' : `${activeMeta?.label} contacts`}
            </span>
            <h2>
              {activeCategory === 'ALL' ? 'Everyone in your address book' : activeMeta?.description}
            </h2>
            <p>
              {data?.totalElements ?? activeCount} {data?.totalElements === 1 ? 'contact' : 'contacts'} in
              this view.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRefreshKey((key) => key + 1)}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        {error ? (
          <div className="api-error-banner">
            <span className="api-error-icon">
              <AlertTriangle size={20} />
            </span>
            <div>
              <strong>Contacts could not be loaded</strong>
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
          emptyTitle={activeCategory === 'ALL' ? 'No contacts yet' : `No ${activeMeta?.label.toLowerCase()} contacts`}
          emptyMessage="Add a contact in this category to see it here."
          emptyActionLabel="Add contact"
          emptyActionTo="/contacts/new"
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
      </section>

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

function LinkButton({ onClick, icon: Icon, label }) {
  return (
    <button type="button" className="btn btn-secondary" onClick={onClick}>
      <Icon size={16} /> {label}
    </button>
  )
}
