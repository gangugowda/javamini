import { Link } from 'react-router-dom'
import { Compass, Home, Search } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="page">
      <div className="card not-found">
        <span className="not-found-icon">
          <Compass size={34} />
        </span>
        <span className="eyebrow">404 · Page not found</span>
        <h1>This page is not in your address book.</h1>
        <p>The link may be broken, or the page may have moved somewhere else.</p>
        <div className="not-found-actions">
          <Link className="btn btn-primary" to="/">
            <Home size={16} /> Back to dashboard
          </Link>
          <Link className="btn btn-secondary" to="/search">
            <Search size={16} /> Search contacts
          </Link>
        </div>
      </div>
    </div>
  )
}
