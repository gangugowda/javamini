import { AlertTriangle, Trash2 } from 'lucide-react'
import Modal from './Modal'
import Avatar from './Avatar'
import CategoryBadge from './CategoryBadge'
import { Spinner } from './Loaders'
import { formatMobile } from '../utils/format'

export default function ConfirmDialog({
  contact,
  title = 'Delete this contact?',
  message,
  confirmLabel = 'Yes, delete contact',
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  return (
    <Modal
      title={title}
      subtitle="This action permanently removes the record from the MySQL database."
      onClose={onCancel}
      danger
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <Spinner size={16} /> : <Trash2 size={16} />}
            {loading ? 'Deleting…' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-icon">
        <AlertTriangle size={24} />
      </div>
      {message ? <p className="confirm-message">{message}</p> : null}
      {contact ? (
        <div className="confirm-contact">
          <Avatar name={contact.name} size="md" />
          <div className="confirm-contact-copy">
            <strong>{contact.name}</strong>
            <span>#{contact.id} · +91 {formatMobile(contact.mobileNumber)}</span>
            <span>{contact.email}</span>
          </div>
          <CategoryBadge value={contact.category} label={contact.categoryLabel} size="sm" />
        </div>
      ) : null}
      {children}
      <p className="confirm-warning">
        Are you sure you want to continue? This cannot be undone.
      </p>
    </Modal>
  )
}
