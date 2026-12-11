import { ChevronLeft, ChevronRight } from 'lucide-react'

function pageNumbers(page, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index)
  }
  const start = Math.max(0, Math.min(page - 2, totalPages - 5))
  return Array.from({ length: 5 }, (_, index) => start + index)
}

export default function Pagination({ page, size, totalElements, totalPages, onPageChange }) {
  if (!totalElements) return null
  const first = page * size + 1
  const last = Math.min((page + 1) * size, totalElements)
  const pages = pageNumbers(page, totalPages)

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="page-info">
        Showing <strong>{first}–{last}</strong> of <strong>{totalElements}</strong>
      </span>
      <div className="page-controls">
        <button
          type="button"
          className="page-btn page-arrow"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 0}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((pageIndex) => (
          <button
            key={pageIndex}
            type="button"
            className={`page-btn ${pageIndex === page ? 'active' : ''}`}
            onClick={() => onPageChange(pageIndex)}
            aria-current={pageIndex === page ? 'page' : undefined}
          >
            {pageIndex + 1}
          </button>
        ))}
        <button
          type="button"
          className="page-btn page-arrow"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1}
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  )
}
