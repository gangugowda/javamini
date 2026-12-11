import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Clock3,
  Copy,
  Download,
  Hash,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import { useToast } from '../components/ToastProvider'
import Avatar from '../components/Avatar'
import CategoryBadge from '../components/CategoryBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import { PageLoader } from '../components/Loaders'
import { categoryMeta } from '../utils/categories'
import {
  downloadBlob,
  filenameFromDisposition,
  formatDate,
  formatMobile,
} from '../utils/format'

export default function ContactDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [contact, setContact] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    contactApi
      .get(id)
      .then((data) => active && setContact(data))
      .catch((apiError) => active && setError(getApiError(apiError).message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id, refreshKey])

  const copyValue = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value)
      pushToast({ type: 'success', title: `${label} copied`, message: value })
    } catch {
      pushToast({ type: 'error', title: 'Copy failed', message: 'Your browser blocked clipboard access.' })
    }
  }

  const handleExport = async () => {
    if (!contact) return
    setExporting(true)
    try {
      const response = await contactApi.exportOne(contact.id)
      const filename = filenameFromDisposition(
        response.headers['content-disposition'],
        `contact-${contact.id}.vcf`,
      )
      downloadBlob(response.data, filename)
      pushToast({ type: 'success', title: 'vCard downloaded', message: filename })
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Export failed', message: getApiError(apiError).message })
    } finally {
      setExporting(false)
    }
  }

  const handleDelete = async () => {
    if (!contact) return
    setDeleting(true)
    try {
      await contactApi.remove(contact.id)
      pushToast({
        type: 'success',
        title: 'Contact deleted',
        message: `${contact.name} was permanently removed.`,
      })
      navigate('/contacts')
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Could not delete contact', message: getApiError(apiError).message })
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <PageLoader label="Loading contact…" />

  if (error || !contact) {
    return (
      <div className="page">
        <div className="card state-card">
          <span className="state-icon error">
            <AlertTriangle size={24} />
          </span>
          <h2>Contact not found</h2>
          <p>{error || 'This contact may have been deleted.'}</p>
          <div className="state-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setRefreshKey((key) => key + 1)}>
              <RefreshCw size={16} /> Retry
            </button>
            <Link className="btn btn-primary" to="/contacts">
              Back to contacts
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const meta = categoryMeta(contact.category)
  const CategoryIcon = meta.icon

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <Link to="/contacts" className="back-link">
            <ArrowLeft size={15} /> Back to all contacts
          </Link>
          <span className="eyebrow">Contact profile</span>
          <h1 className="page-title">Contact details</h1>
          <p className="page-subtitle">A complete view of this record, loaded from MySQL.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
            <Download size={16} /> {exporting ? 'Exporting…' : 'Export vCard'}
          </button>
          <Link className="btn btn-secondary" to={`/contacts/${contact.id}/edit`}>
            <Pencil size={16} /> Edit
          </Link>
          <button type="button" className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </header>

      <div className="detail-layout">
        <section className="card profile-card">
          <div className="profile-cover" aria-hidden="true">
            <span className="profile-cover-orb orb-a" />
            <span className="profile-cover-orb orb-b" />
          </div>
          <div className="profile-body">
            <Avatar name={contact.name} size="xl" className="profile-avatar" />
            <h2>{contact.name}</h2>
            <div className="profile-badges">
              <CategoryBadge value={contact.category} label={contact.categoryLabel} />
              <span className="id-chip">#{contact.id}</span>
            </div>
            <p className="profile-category-note">{meta.description}</p>

            <div className="profile-actions">
              <a className="btn btn-primary" href={`tel:+91${contact.mobileNumber}`}>
                <Phone size={16} /> Call
              </a>
              <a className="btn btn-secondary" href={`mailto:${contact.email}`}>
                <Mail size={16} /> Email
              </a>
            </div>

            <div className="profile-meta">
              <div>
                <span>Added</span>
                <strong>{formatDate(contact.createdAt)}</strong>
              </div>
              <div>
                <span>Last updated</span>
                <strong>{formatDate(contact.updatedAt)}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="card details-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <MessageCircle size={18} />
            </div>
            <div>
              <h2>Contact information</h2>
              <p>Stored securely through the Spring Boot REST API.</p>
            </div>
          </header>

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-icon tone-blue">
                <Phone size={18} />
              </span>
              <div>
                <span className="detail-label">Mobile number</span>
                <strong>+91 {formatMobile(contact.mobileNumber)}</strong>
                <div className="detail-links">
                  <a href={`tel:+91${contact.mobileNumber}`}>Call</a>
                  <button type="button" onClick={() => copyValue(contact.mobileNumber, 'Mobile number')}>
                    <Copy size={13} /> Copy
                  </button>
                </div>
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-icon tone-violet">
                <Mail size={18} />
              </span>
              <div>
                <span className="detail-label">Email address</span>
                <strong className="break">{contact.email}</strong>
                <div className="detail-links">
                  <a href={`mailto:${contact.email}`}>Send email</a>
                  <button type="button" onClick={() => copyValue(contact.email, 'Email address')}>
                    <Copy size={13} /> Copy
                  </button>
                </div>
              </div>
            </div>

            <div className="detail-item">
              <span className={`detail-icon tone-${meta.tone}`}>
                <CategoryIcon size={18} />
              </span>
              <div>
                <span className="detail-label">Category</span>
                <strong>{contact.categoryLabel}</strong>
                <span className="detail-sub">Used for filtering and dashboard statistics</span>
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-icon tone-indigo">
                <Hash size={18} />
              </span>
              <div>
                <span className="detail-label">Contact ID</span>
                <strong>#{contact.id}</strong>
                <span className="detail-sub">Generated automatically by MySQL</span>
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-icon tone-teal">
                <CalendarDays size={18} />
              </span>
              <div>
                <span className="detail-label">Created on</span>
                <strong>{formatDate(contact.createdAt, true)}</strong>
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-icon tone-amber">
                <Clock3 size={18} />
              </span>
              <div>
                <span className="detail-label">Last updated</span>
                <strong>{formatDate(contact.updatedAt, true)}</strong>
                <span className="detail-sub">Updated automatically on every edit</span>
              </div>
            </div>
          </div>

          <div className="detail-security">
            <ShieldCheck size={18} />
            <div>
              <strong>Data integrity protected</strong>
              <p>
                Mobile numbers and emails are validated and unique. This contact is persisted in
                the MySQL database and survives application restarts.
              </p>
            </div>
          </div>
        </section>
      </div>

      {deleteOpen ? (
        <ConfirmDialog
          contact={contact}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      ) : null}
    </div>
  )
}
