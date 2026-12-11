import { NavLink } from 'react-router-dom'
import {
  ChevronLeft,
  Clock3,
  ContactRound,
  FolderKanban,
  LayoutDashboard,
  Search,
  Settings,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react'

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/contacts', label: 'All Contacts', icon: Users },
      { to: '/contacts/new', label: 'Add Contact', icon: UserPlus },
      { to: '/search', label: 'Search Contacts', icon: Search },
    ],
  },
  {
    label: 'Organize',
    items: [
      { to: '/categories', label: 'Categories', icon: FolderKanban },
      { to: '/recently-added', label: 'Recently Added', icon: Clock3 },
    ],
  },
  {
    label: 'System',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
]

export default function Sidebar({ collapsed, mobileOpen, onToggle, onCloseMobile }) {
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <ContactRound size={22} />
          </span>
          <div className="brand-copy">
            <strong>Contactly</strong>
            <span>Management System</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div className="nav-section" key={group.label}>
              <span className="nav-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className="nav-icon">
                      <Icon size={19} strokeWidth={2} />
                    </span>
                    <span className="nav-text">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className="sidebar-note-icon">
              <Sparkles size={17} />
            </span>
            <div>
              <strong>Everything in sync</strong>
              <p>Your contacts are stored safely in MySQL.</p>
            </div>
          </div>

          <button type="button" className="collapse-btn" onClick={onToggle}>
            <ChevronLeft size={17} className={collapsed ? 'flip' : ''} />
            <span>{collapsed ? 'Expand' : 'Collapse sidebar'}</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
