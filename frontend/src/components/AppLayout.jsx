import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const PAGE_TITLES = [
  { match: /^\/$/, title: 'Dashboard' },
  { match: /^\/contacts\/new$/, title: 'Add Contact' },
  { match: /^\/contacts\/\d+\/edit$/, title: 'Edit Contact' },
  { match: /^\/contacts\/\d+$/, title: 'Contact Details' },
  { match: /^\/contacts$/, title: 'All Contacts' },
  { match: /^\/search$/, title: 'Search Contacts' },
  { match: /^\/categories$/, title: 'Categories' },
  { match: /^\/recently-added$/, title: 'Recently Added' },
  { match: /^\/settings$/, title: 'Settings' },
]

function resolveTitle(pathname) {
  return PAGE_TITLES.find((entry) => entry.match.test(pathname))?.title || 'Contact Management'
}

export default function AppLayout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('cms.sidebar.collapsed') === 'true',
  )
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    localStorage.setItem('cms.sidebar.collapsed', String(collapsed))
  }, [collapsed])

  useEffect(() => {
    document.title = `${resolveTitle(location.pathname)} · Contact Management System`
  }, [location.pathname])

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-is-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggle={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {mobileOpen ? (
        <button
          type="button"
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="main-shell">
        <Topbar
          pageTitle={resolveTitle(location.pathname)}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="page-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>Contact Management System</span>
          <span className="footer-dot" />
          <span>React + Spring Boot + MySQL</span>
        </footer>
      </div>
    </div>
  )
}
