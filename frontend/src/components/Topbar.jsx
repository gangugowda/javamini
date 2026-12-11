import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Plus, Search, Server } from 'lucide-react'
import { contactApi } from '../api/client'

export default function Topbar({ pageTitle, onOpenMenu }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [connection, setConnection] = useState('checking')

  useEffect(() => {
    let active = true

    const check = () => {
      contactApi
        .health()
        .then(() => active && setConnection('online'))
        .catch(() => active && setConnection('offline'))
    }

    check()
    const interval = setInterval(check, 60000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  const handleSearch = (event) => {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search')
    setQuery('')
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <div className="topbar-title">
          <span>Workspace</span>
          <strong>{pageTitle}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <form className="topbar-search" onSubmit={handleSearch} role="search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Quick search…"
            aria-label="Quick search contacts"
          />
          <kbd>↵</kbd>
        </form>

        <span
          className={`connection-pill ${connection}`}
          title={connection === 'online' ? 'Connected to the Spring Boot API' : 'Backend unavailable'}
        >
          <span className="status-dot" />
          <Server size={14} />
          <span>{connection === 'online' ? 'API online' : connection === 'offline' ? 'API offline' : 'Checking'}</span>
        </span>

        <button
          type="button"
          className="btn btn-primary btn-sm topbar-add"
          onClick={() => navigate('/contacts/new')}
        >
          <Plus size={16} />
          <span>Add contact</span>
        </button>

        <div className="topbar-avatar" title="Contact Management System">
          CM
        </div>
      </div>
    </header>
  )
}
