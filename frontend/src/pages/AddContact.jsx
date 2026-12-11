import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  Database,
  Fingerprint,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import ContactForm from '../components/ContactForm'
import DuplicateDialog from '../components/DuplicateDialog'
import { useToast } from '../components/ToastProvider'

export default function AddContact() {
  const navigate = useNavigate()
  const { pushToast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [duplicate, setDuplicate] = useState(null)

  const handleSubmit = async (values) => {
    setSubmitting(true)
    setServerErrors({})
    setFormError('')
    setDuplicate(null)

    try {
      const check = await contactApi.checkDuplicate({
        mobileNumber: values.mobileNumber,
        email: values.email,
      })

      if (check.duplicate) {
        setDuplicate(check)
        pushToast({
          type: 'warning',
          title: 'Duplicate contact detected',
          message: 'Review the existing contact before saving a new one.',
        })
        return
      }

      const created = await contactApi.create(values)
      pushToast({
        type: 'success',
        title: 'Contact added successfully',
        message: `${created.name} was saved with contact ID #${created.id}.`,
      })
      navigate(`/contacts/${created.id}`)
    } catch (error) {
      const apiError = getApiError(error)
      if (apiError.status === 409 && apiError.conflictingContacts.length) {
        setDuplicate({
          duplicate: true,
          conflicts: [apiError.message],
          existingContacts: apiError.conflictingContacts,
        })
        pushToast({ type: 'warning', title: 'Duplicate contact', message: apiError.message })
      } else {
        setServerErrors(apiError.fieldErrors)
        setFormError(apiError.message)
        pushToast({ type: 'error', title: 'Could not add contact', message: apiError.message })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <Link to="/contacts" className="back-link">
            <ArrowLeft size={15} /> Back to contacts
          </Link>
          <span className="eyebrow">
            <UserPlus size={14} /> New record
          </span>
          <h1 className="page-title">Add a new contact</h1>
          <p className="page-subtitle">
            Fill in the details below. The contact ID is generated automatically by the database.
          </p>
        </div>
      </header>

      <div className="form-layout">
        <section className="card form-card">
          <div className="form-card-header">
            <div className="card-heading-icon">
              <UserPlus size={19} />
            </div>
            <div>
              <h2>Contact details</h2>
              <p>All three fields are validated on the client and the Java server.</p>
            </div>
            <span className="soft-badge">
              <Fingerprint size={14} /> ID auto-generated
            </span>
          </div>

          <ContactForm
            mode="create"
            onSubmit={handleSubmit}
            onCancel={() => navigate('/contacts')}
            submitting={submitting}
            serverErrors={serverErrors}
            formError={formError}
            submitLabel="Save contact"
          />
        </section>

        <aside className="form-aside">
          <section className="aside-highlight">
            <span className="aside-highlight-icon">
              <Sparkles size={20} />
            </span>
            <h2>Built for a clean address book</h2>
            <p>
              A few checks run before anything is written to MySQL, so your contact list stays
              accurate from day one.
            </p>
            <ul className="aside-checklist">
              <li>
                <BadgeCheck size={16} />
                <span>10-digit mobile and email validation</span>
              </li>
              <li>
                <ShieldCheck size={16} />
                <span>Duplicate mobile and email detection</span>
              </li>
              <li>
                <Database size={16} />
                <span>Permanent MySQL persistence</span>
              </li>
            </ul>
          </section>

          <section className="card aside-card">
            <h3>Save flow</h3>
            <ol className="flow-list">
              <li>
                <span>1</span>
                <div>
                  <strong>Validate</strong>
                  <small>React and Bean Validation check every field.</small>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>Detect duplicates</strong>
                  <small>Mobile number and email are compared with existing rows.</small>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>Save to MySQL</strong>
                  <small>Spring Data JPA writes the record through Hibernate.</small>
                </div>
              </li>
            </ol>
          </section>

          <section className="aside-tip">
            <strong>Quick tip</strong>
            <p>
              Use a category such as Family, Friends or College to make filtering and dashboard
              statistics more useful.
            </p>
          </section>
        </aside>
      </div>

      {duplicate ? (
        <DuplicateDialog
          info={duplicate}
          onClose={() => setDuplicate(null)}
          onReview={(contact) => {
            setDuplicate(null)
            navigate(`/contacts/${contact.id}`)
          }}
        />
      ) : null}
    </div>
  )
}
