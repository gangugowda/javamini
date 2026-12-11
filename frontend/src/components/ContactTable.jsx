import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react'
import Avatar from './Avatar'
import CategoryBadge from './CategoryBadge'
import EmptyState from './EmptyState'
import { TableSkeleton } from './Loaders'
import { formatDate, formatMobile } from '../utils/format'

const COLUMNS = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Full name' },
  { key: 'mobileNumber', label: 'Mobile number' },
  { key: 'email', label: 'Email address' },
  { key: 'category', label: 'Category' },
]

function SortButton({ column, sortBy, sortDir, onSort }) {
  const active = sortBy === column.key
  const Icon = active ? (sortDir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
  return (
    <button
      type="button"
      className={`th-sort ${active ? 'active' : ''}`}
      onClick={() => onSort?.(column.key)}
    >
      {column.label}
      <Icon size={13} />
    </button>
  )
}

export default function ContactTable({
  contacts = [],
  loading = false,
  sortBy,
  sortDir,
  onSort,
  onView,
  onEdit,
  onDelete,
  onExport,
  emptyTitle = 'No contacts found',
  emptyMessage = 'Add your first contact and it will appear here.',
  emptyActionLabel = 'Add contact',
  emptyActionTo = '/contacts/new',
  emptyAction,
}) {
  if (loading) {
    return (
      <div className="card table-card">
        <TableSkeleton rows={6} />
      </div>
    )
  }

  if (!contacts.length) {
    return (
      <div className="card table-card">
        <EmptyState
          title={emptyTitle}
          message={emptyMessage}
          actionLabel={emptyActionLabel}
          actionTo={emptyActionTo}
          onAction={emptyAction}
        />
      </div>
    )
  }

  return (
    <div className="card table-card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {COLUMNS.map((column) =>
                column.key === 'id' || column.key === 'name' ? (
                  <th key={column.key} scope="col">
                    <SortButton column={column} sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                  </th>
                ) : (
                  <th key={column.key} scope="col">
                    {column.label}
                  </th>
                ),
              )}
              <th scope="col" className="actions-heading">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((contact) => (
              <tr key={contact.id}>
                <td>
                  <span className="id-chip">#{contact.id}</span>
                </td>
                <td>
                  <div className="contact-cell">
                    <Avatar name={contact.name} size="sm" />
                    <div>
                      <Link className="contact-name" to={`/contacts/${contact.id}`}>
                        {contact.name}
                      </Link>
                      <span className="contact-sub">Added {formatDate(contact.createdAt)}</span>
                    </div>
                  </div>
                </td>
                <td className="nowrap mobile-number">+91 {formatMobile(contact.mobileNumber)}</td>
                <td className="email-cell">{contact.email}</td>
                <td>
                  <CategoryBadge value={contact.category} label={contact.categoryLabel} />
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => onView?.(contact)}
                      title="View contact"
                      aria-label={`View ${contact.name}`}
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => onEdit?.(contact)}
                      title="Edit contact"
                      aria-label={`Edit ${contact.name}`}
                    >
                      <Pencil size={16} />
                    </button>
                    {onExport ? (
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => onExport(contact)}
                        title="Export vCard"
                        aria-label={`Export ${contact.name}`}
                      >
                        <Download size={16} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="action-btn danger"
                      onClick={() => onDelete?.(contact)}
                      title="Delete contact"
                      aria-label={`Delete ${contact.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mobile-contact-list">
        {contacts.map((contact) => (
          <article className="mobile-contact-card" key={contact.id}>
            <div className="mobile-contact-top">
              <Avatar name={contact.name} size="md" />
              <div className="mobile-contact-name">
                <Link to={`/contacts/${contact.id}`}>{contact.name}</Link>
                <span>#{contact.id} · +91 {formatMobile(contact.mobileNumber)}</span>
              </div>
              <CategoryBadge value={contact.category} label={contact.categoryLabel} size="sm" />
            </div>
            <p className="mobile-contact-email">{contact.email}</p>
            <div className="mobile-contact-actions">
              <ButtonLite icon={Eye} label="View" onClick={() => onView?.(contact)} />
              <ButtonLite icon={Pencil} label="Edit" onClick={() => onEdit?.(contact)} />
              {onExport ? (
                <ButtonLite icon={Download} label="vCard" onClick={() => onExport(contact)} />
              ) : null}
              <ButtonLite
                icon={Trash2}
                label="Delete"
                danger
                onClick={() => onDelete?.(contact)}
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

function ButtonLite({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button type="button" className={`lite-btn ${danger ? 'danger' : ''}`} onClick={onClick}>
      <Icon size={15} />
      {label}
    </button>
  )
}
