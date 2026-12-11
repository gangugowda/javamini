import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Clock3,
  Plus,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import { useToast } from '../components/ToastProvider'
import ContactTable from '../components/ContactTable'
import Pagination from '../components/Pagination'
import ConfirmDialog from '../components/ConfirmDialog'
import { downloadBlob, filenameFromDisposition, formatDate } from '../utils/format'

const PAGE_SIZE = 10

export default function RecentlyAdded() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    contactApi
      .list({
        page,
        size: PAGE_SIZE,
        sortBy: 'createdAt',
        sortDir: 'desc',
      })
      .then((response) => active && setData(response))
      .catch((apiError) => active && setError(getApiError(apiError).message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [page, refreshKey])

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

  const newest = data?.content?.[0]

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <span className="eyebrow">
            <Clock3 size={14} /> Timeline
          </span>
          <h1 className="page-title">Recently added</h1>
          <p className="page-subtitle">
            The newest records in your address book, sorted by creation time.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/contacts/new')}>
            <Plus size={16} /> Add contact
          </button>
        </div>
      </header>

      <section className="recent-banner">
        <div className="recent-banner-icon">
          <UserPlus size={22} />
        </div>
        <div>
          <span className="hero-kicker">
            <Sparkles size={13} /> {data?.totalElements ?? 0} total contacts
          </span>
          <h2>
            {newest
              ? `Newest contact: ${newest.name}`
              : 'Your address book is waiting for its first contact'}
          </h2>
          <p>
            {newest
              ? `Added on ${formatDate(newest.createdAt, true)}. New entries are always stored in MySQL.`
              : 'Add a contact to begin building your personal contact timeline.'}
          </p>
        </div>
        {newest ? (
          <button type="button" className="btn btn-light btn-sm" onClick={() => navigate(`/contacts/${newest.id}`)}>
            View newest contact
          </button>
        ) : null}
      </section>

      {error ? (
        <div className="api-error-banner">
          <span className="api-error-icon">
            <AlertTriangle size={20} />
          </span>
          <div>
            <strong>Could not load recent contacts</strong>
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
        onView={(contact) => navigate(`/contacts/${contact.id}`)}
        onEdit={(contact) => navigate(`/contacts/${contact.id}/edit`)}
        onDelete={(contact) => setDeleteTarget(contact)}
        onExport={handleExport}
        emptyTitle="No contacts added yet"
        emptyMessage="Your most recently added contacts will show up here."
        emptyActionLabel="Add your first contact"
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
