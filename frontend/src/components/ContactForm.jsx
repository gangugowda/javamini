import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, Save } from 'lucide-react'
import { CATEGORY_OPTIONS } from '../utils/categories'
import { Spinner } from './Loaders'

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const NAME_PATTERN = /^[\p{L}\p{M} .'-]{2,100}$/u

function validate(values, mode) {
  const errors = {}
  const name = values.name.trim()
  const mobile = values.mobileNumber.trim()
  const email = values.email.trim()

  if (!name) {
    errors.name = 'Full name is required.'
  } else if (name.length < 2) {
    errors.name = 'Name must contain at least 2 characters.'
  } else if (!NAME_PATTERN.test(name)) {
    errors.name = "Use letters, spaces, dots, apostrophes or hyphens only."
  }

  if (!mobile && mode === 'create') {
    errors.mobileNumber = 'Mobile number is required.'
  } else if (mobile && !/^\d{10}$/.test(mobile)) {
    errors.mobileNumber = 'Enter exactly 10 digits.'
  }

  if (!email && mode === 'create') {
    errors.email = 'Email address is required.'
  } else if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.category) {
    errors.category = 'Choose a category.'
  }

  return errors
}

export default function ContactForm({
  mode = 'create',
  initialValues,
  onSubmit,
  onCancel,
  submitting = false,
  serverErrors = {},
  formError = '',
  submitLabel,
}) {
  const [values, setValues] = useState(() => ({
    name: '',
    mobileNumber: '',
    email: '',
    category: 'OTHERS',
    ...initialValues,
  }))
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  useEffect(() => {
    setErrors((current) => ({ ...current, ...serverErrors }))
  }, [serverErrors])

  const setField = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const markTouched = (field) => setTouched((current) => ({ ...current, [field]: true }))

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = validate(values, mode)
    setErrors(nextErrors)
    setTouched({ name: true, mobileNumber: true, email: true, category: true })
    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0]
      document.getElementById(`field-${firstField}`)?.focus()
      return
    }
    onSubmit?.({
      name: values.name.trim(),
      mobileNumber: values.mobileNumber.trim(),
      email: values.email.trim(),
      category: values.category,
    })
  }

  const showError = (field) => (touched[field] || errors[field]) && errors[field]

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      {formError ? (
        <div className="form-alert" role="alert">
          <AlertCircle size={18} />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="form-section">
        <div className="form-section-heading">
          <span className="step-dot">1</span>
          <div>
            <h3>Basic information</h3>
            <p>The name displayed across your address book.</p>
          </div>
        </div>

        <div className="field">
          <label htmlFor="field-name">
            Full name <span className="required">*</span>
          </label>
          <input
            id="field-name"
            className={`input ${showError('name') ? 'has-error' : ''}`}
            type="text"
            value={values.name}
            onChange={(event) => setField('name', event.target.value)}
            onBlur={() => markTouched('name')}
            placeholder="e.g. Aarav Sharma"
            maxLength={100}
            autoComplete="name"
            autoFocus
            aria-invalid={Boolean(showError('name'))}
          />
          {showError('name') ? <span className="field-error">{showError('name')}</span> : null}
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-heading">
          <span className="step-dot">2</span>
          <div>
            <h3>Contact details</h3>
            <p>Add a valid 10-digit mobile number and email address.</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="field-mobileNumber">
              Mobile number <span className="required">*</span>
            </label>
            <div className={`input-prefix ${showError('mobileNumber') ? 'has-error' : ''}`}>
              <span>+91</span>
              <input
                id="field-mobileNumber"
                className="input"
                type="tel"
                inputMode="numeric"
                value={values.mobileNumber}
                onChange={(event) =>
                  setField('mobileNumber', event.target.value.replace(/\D/g, '').slice(0, 10))
                }
                onBlur={() => markTouched('mobileNumber')}
                placeholder="9876543210"
                maxLength={10}
                autoComplete="tel-national"
                aria-invalid={Boolean(showError('mobileNumber'))}
              />
            </div>
            {showError('mobileNumber') ? (
              <span className="field-error">{showError('mobileNumber')}</span>
            ) : (
              <span className="field-hint">Exactly 10 digits, no spaces or country code.</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="field-email">
              Email address <span className="required">*</span>
            </label>
            <input
              id="field-email"
              className={`input ${showError('email') ? 'has-error' : ''}`}
              type="email"
              value={values.email}
              onChange={(event) => setField('email', event.target.value)}
              onBlur={() => markTouched('email')}
              placeholder="name@example.com"
              maxLength={150}
              autoComplete="email"
              aria-invalid={Boolean(showError('email'))}
            />
            {showError('email') ? <span className="field-error">{showError('email')}</span> : null}
          </div>
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-heading">
          <span className="step-dot">3</span>
          <div>
            <h3>Category</h3>
            <p>Group this contact so it is easy to find later.</p>
          </div>
        </div>

        <div className="category-picker" role="radiogroup" aria-label="Contact category">
          {CATEGORY_OPTIONS.map((category) => {
            const Icon = category.icon
            const selected = values.category === category.value
            return (
              <button
                type="button"
                key={category.value}
                role="radio"
                aria-checked={selected}
                className={`category-option tone-${category.tone} ${selected ? 'selected' : ''}`}
                onClick={() => setField('category', category.value)}
              >
                <span className="category-option-icon">
                  <Icon size={18} />
                </span>
                <span>
                  <strong>{category.label}</strong>
                  <small>{category.description}</small>
                </span>
                <span className="radio-indicator" />
              </button>
            )
          })}
        </div>
        {showError('category') ? <span className="field-error">{showError('category')}</span> : null}
      </div>

      {mode === 'edit' ? (
        <p className="form-note">
          Leave a field blank to keep its current value. Only the fields you change are updated.
        </p>
      ) : null}

      <div className="form-actions">
        {onCancel ? (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
            <ArrowLeft size={16} />
            Cancel
          </button>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? <Spinner size={17} /> : <Save size={17} />}
          {submitting ? 'Saving…' : submitLabel || (mode === 'edit' ? 'Save changes' : 'Add contact')}
        </button>
      </div>
    </form>
  )
}
