import { AlertTriangle, ArrowUpRight } from 'lucide-react'
import Modal from './Modal'
import Avatar from './Avatar'
import CategoryBadge from './CategoryBadge'

export default function DuplicateDialog({ info, onClose, onReview }) {
  if (!info) return null
  const contacts = info.existingContacts || []
  const conflicts = info.conflicts || []

  return (
    <Modal
      title="Duplicate contact detected"
      subtitle="This mobile number or email address already belongs to an existing contact."
      onClose={onClose}
      danger
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel and review
          </button>
          {contacts[0] ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onReview?.(contacts[0])}
            >
              Open existing contact
              <ArrowUpRight size={16} />
            </button>
          ) : null}
        </>
      }
    >
      <div className="duplicate-banner">
        <span className="duplicate-icon">
          <AlertTriangle size={22} />
        </span>
        <div>
          <strong>Nothing has been saved.</strong>
          <p>
            Change the mobile number or email address, or open the existing record below to
            update it instead.
          </p>
        </div>
      </div>

      {conflicts.length ? (
        <ul className="conflict-list">
          {conflicts.map((conflict) => (
            <li key={conflict}>{conflict}</li>
          ))}
        </ul>
      ) : null}

      <div className="duplicate-list">
        {contacts.map((contact) => (
          <button
            type="button"
            className="duplicate-card"
            key={contact.id}
            onClick={() => onReview?.(contact)}
          >
            <Avatar name={contact.name} size="md" />
            <div className="duplicate-copy">
              <strong>{contact.name}</strong>
              <span>+91 {contact.mobileNumber}</span>
              <span>{contact.email}</span>
              <span className="duplicate-id">Contact #{contact.id}</span>
            </div>
            <CategoryBadge value={contact.category} label={contact.categoryLabel} size="sm" />
          </button>
        ))}
      </div>
    </Modal>
  )
}
