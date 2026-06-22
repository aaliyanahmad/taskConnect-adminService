import React, { useState } from 'react'
import { Icon } from './Icon'
import { useAdmin } from '../hooks/useAdmin'
import { useAuth } from '../context/AuthProvider'

export function AdminShell({ sections, activeSection, onNavigate, stats, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const { state, actions } = useAdmin()
  const { signOut } = useAuth()
  const unreadNotifications = state.notifications.filter((item) => !item.read)

  const handleFooterClick = (item) => {
    actions.refreshCoreStats?.()
    if (item?.href) {
      window.location.hash = item.href
    }
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <aside className={`sidebar ${sidebarOpen ? 'is-open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
        <div className="brand-block">
          <img src="/favicon.png" alt="TaskConnect" className="brand-logo" />
          <div className="brand-copy">
            <div className="brand-title">TaskConnect</div>
          </div>
        </div>

        <div className="nav-scroll">
          <nav className="nav-list">
            {sections.map((section) => {
              if (section.type === 'page') {
                return (
                  <button
                    key={section.id}
                    className={`nav-item ${activeSection === section.id ? 'active' : ''}`}
                    onClick={() => {
                      onNavigate(section.id)
                      setSidebarOpen(false)
                    }}
                    type="button"
                    title={section.label}
                  >
                    <span className="nav-icon">
                      <Icon name={section.icon} />
                    </span>
                    <span>{section.label}</span>
                  </button>
                )
              }

              const groupActive = section.items.some((item) => item.id === activeSection)

              return (
                <section key={section.id} className="nav-group">
                  <div className={`nav-group-label ${groupActive ? 'active' : ''}`}>
                    <span className="nav-icon">
                      <Icon name={section.icon} />
                    </span>
                    <span>{section.label}</span>
                  </div>

                  <div className="nav-sublist">
                    {section.items.map((item) => (
                      <button
                        key={item.id}
                        className={`nav-item nav-subitem ${activeSection === item.id ? 'active' : ''}`}
                        onClick={() => {
                          onNavigate(item.id)
                          setSidebarOpen(false)
                        }}
                        type="button"
                        title={item.label}
                      >
                        <span className="nav-subitem-marker" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button className="logout-button" type="button" onClick={() => { signOut(); window.location.hash = '#login' }}>
            <Icon name="logout" />
            Log out
          </button>
        </div>
      </aside>

      {sidebarOpen ? <button className="overlay" type="button" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} /> : null}

      <div className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-only" type="button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Icon name="menu" />
            </button>
            <button
              className="icon-button sidebar-toggle desktop-only"
              type="button"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-pressed={sidebarCollapsed}
            >
              <Icon name={sidebarCollapsed ? 'expand' : 'collapse'} />
            </button>
          </div>

          <img src="/favicon.png" alt="TaskConnect" className="topbar-brand-icon" />

          <div className="topbar-actions">
            <div className="notification-wrap">
              <button className="icon-button" type="button" aria-label="Notifications" onClick={() => setNotificationsOpen((value) => !value)}>
                <Icon name="bell" />
                {unreadNotifications.length ? <span className="notification-badge">{unreadNotifications.length}</span> : null}
              </button>
              {notificationsOpen ? (
                <div className="notification-dropdown panel">
                  <div className="notification-dropdown-header">
                    <strong>Notifications</strong>
                    <button className="text-button" type="button" onClick={() => setNotificationsOpen(false)}>Close</button>
                  </div>
                  <div className="notification-list compact">
                    {state.notifications.slice(0, 4).map((item) => (
                      <button key={item.id} className={`notification-card notification-card-button ${item.read ? 'is-read' : ''}`} type="button" onClick={() => actions.markNotificationRead(item.id)}>
                        <strong>{item.title}</strong>
                        <p>{item.body}</p>
                        <div className="notification-meta">
                          <span>{item.audience}</span>
                          <span>{item.time}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="profile-chip">
              <div className="profile-avatar" aria-hidden="true">
                <img src="/favicon.png" alt="" className="profile-avatar-image" />
              </div>
              <div>
                <div className="profile-name">Shamsia</div>
                <div className="profile-role">Admin</div>
              </div>
            </div>
          </div>
        </header>

        <main className="content-area">
          {children}

          <section className="shell-footer-stats">
            {stats.map((item) => (
              <button
                key={item.label}
                className="mini-stat-card"
                type="button"
                onClick={() => handleFooterClick(item)}
                disabled={state.loading}
                aria-busy={state.loading}
                title="Open details"
              >
                <div className="mini-stat-label">{item.label}</div>
                <div className="mini-stat-value">{item.value}</div>
              </button>
            ))}
          </section>
        </main>
      </div>
    </div>
  )
}