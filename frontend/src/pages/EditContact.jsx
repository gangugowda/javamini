import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  PencilLine,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import ContactForm from '../components/ContactForm'
import DuplicateDialog from '../components/DuplicateDialog'
import Avatar from '../components/Avatar'
import CategoryBadge from '../components/CategoryBadge'
import { PageLoader } from '../components/Loaders'
import { useToast } from '../components/ToastProvider'
import { formatDate, formatMobile } from '../utils/format'

export default function EditContact() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [contact, setContact] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [duplicate, setDuplicate] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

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

  const handleSubmit = async (values) => {
    if (!contact) return
    const payload = { category: values.category }
    if (values.name) payload.name = values.name
    if (values.mobileNumber) payload.mobileNumber = values.mobileNumber
    if (values.email) payload.email = values.email

    const hasChanges =
      (payload.name && payload.name !== contact.name) ||
      (payload.mobileNumber && payload.mobileNumber !== contact.mobileNumber) ||
      (payload.email && payload.email !== contact.email) ||
      payload.category !== contact.category

    if (!hasChanges) {
      pushToast({
        type: 'info',
        title: 'No changes to save',
        message: 'Update at least one field before saving.',
      })
      return
    }

    setSubmitting(true)
    setServerErrors({})
    setFormError('')
    setDuplicate(null)

    try {
      const mobileChanged = payload.mobileNumber && payload.mobileNumber !== contact.mobileNumber
      const emailChanged = payload.email && payload.email !== contact.email

      if (mobileChanged || emailChanged) {
        const check = await contactApi.checkDuplicate({
          mobileNumber: payload.mobileNumber || undefined,
          email: payload.email || undefined,
          excludeId: contact.id,
        })
        if (check.duplicate) {
          setDuplicate(check)
          pushToast({
            type: 'warning',
            title: 'Duplicate contact detected',
            message: 'This mobile number or email is already used by another contact.',
          })
          return
        }
      }

      const updated = await contactApi.update(contact.id, payload)
      pushToast({
        type: 'success',
        title: 'Contact updated',
        message: `${updated.name}'s details were saved successfully.`,
      })
      navigate(`/contacts/${updated.id}`)
    } catch (apiError) {
      const parsed = getApiError(apiError)
      if (parsed.status === 409 && parsed.conflictingContacts.length) {
        setDuplicate({
          duplicate: true,
          conflicts: [parsed.message],
          existingContacts: parsed.conflictingContacts,
        })
      } else {
        setServerErrors(parsed.fieldErrors)
        setFormError(parsed.message)
      }
      pushToast({ type: 'error', title: 'Could not update contact', message: parsed.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoader label="Loading contact details…" />

  if (error || !contact) {
    return (
      <div className="page">
        <div className="card state-card">
          <span className="state-icon error">
            <AlertTriangle size={24} />
          </span>
          <h2>Contact unavailable</h2>
          <p>{error || 'The requested contact could not be found.'}</p>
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

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <Link to={`/contacts/${contact.id}`} className="back-link">
            <ArrowLeft size={15} /> Back to contact
          </Link>
          <span className="eyebrow">
            <PencilLine size={14} /> Editing #{contact.id}
          </span>
          <h1 className="page-title">Edit {contact.name}</h1>
          <p className="page-subtitle">
            Change only what you need. Empty fields keep their existing values.
          </p>
        </div>
      </header>

      <div className="form-layout">
        <section className="card form-card">
          <div className="form-card-header">
            <div className="card-heading-icon">
              <PencilLine size={19} />
            </div>
            <div>
              <h2>Update contact</h2>
              <p>Changes are validated and persisted through the Java REST API.</p>
            </div>
            <span className="soft-badge">ID #{contact.id}</span>
          </div>

          <ContactForm
            mode="edit"
            initialValues={{
              name: contact.name,
              mobileNumber: contact.mobileNumber,
              email: contact.email,
              category: contact.category,
            }}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/contacts/${contact.id}`)}
            submitting={submitting}
            serverErrors={serverErrors}
            formError={formError}
            submitLabel="Save changes"
          />
        </section>

        <aside className="form-aside">
          <section className="card edit-preview-card">
            <span className="eyebrow">
              <UserRound size={14} /> Current record
            </span>
            <div className="edit-preview-person">
              <Avatar name={contact.name} size="xl" />
              <div>
                <h2>{contact.name}</h2>
                <span>+91 {formatMobile(contact.mobileNumber)}</span>
                <small>{contact.email}</small>
              </div>
            </div>
            <CategoryBadge value={contact.category} label={contact.categoryLabel} />
            <dl className="mini-details">
              <div>
                <dt>Contact ID</dt>
                <dd>#{contact.id}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDate(contact.createdAt)}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{formatDate(contact.updatedAt, true)}</dd>
              </div>
            </dl>
          </section>

          <section className="aside-tip green">
            <span className="aside-tip-icon">
              <ShieldCheck size={20} />
            </span>
            <strong>Selective updates</strong>
            <p>
              Leave any field blank to preserve the stored value. The backend only writes fields
              you actually change.
            </p>
          </section>
        </aside>
      </div>

      {duplicate ? (
        <DuplicateDialog
          info={duplicate}
          onClose={() => setDuplicate(null)}
          onReview={(existing) => {
            setDuplicate(null)
            navigate(`/contacts/${existing.id}`)
          }}
        />
      ) : null}
    </div>
  )
}
