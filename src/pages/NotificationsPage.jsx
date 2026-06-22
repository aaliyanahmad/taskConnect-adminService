import React from 'react'
import { useEffect, useState } from 'react'
import { Badge, Panel, SectionHeader } from '../components/PageCommon'
import { Icon } from '../components/Icon'
import { useAdmin } from '../hooks/useAdmin'
import { mapStatusTone } from '../services/adminApi'

export function NotificationsPage() {
  const { state, actions } = useAdmin()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState('Admins')
  const [channel, setChannel] = useState('In-app')
  const [viewFilter, setViewFilter] = useState('all')

  useEffect(() => {
    const applyHashFilter = () => {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '')
      const filterParam = String(params.get('filter') || '').toLowerCase()
      setViewFilter(filterParam === 'unread' ? 'unread' : 'all')
    }

    applyHashFilter()
    window.addEventListener('hashchange', applyHashFilter)
    return () => window.removeEventListener('hashchange', applyHashFilter)
  }, [])

  const notifications = state.notifications.map((item) => ({
    ...item,
    isRead: item.read ?? item.is_read ?? false,
    timestamp: item.time || formatDateTime(item.sent_at || item.created_at),
    audienceLabel: item.audience || 'Users',
    channelLabel: item.channel || 'In-app',
  }))

  const visibleNotifications = viewFilter === 'unread'
    ? notifications.filter((item) => !item.isRead)
    : notifications

  async function sendNotification(event) {
    event.preventDefault()
    await actions.addNotification({ title, body, audience, channel, time: 'Just now' })
    setTitle('')
    setBody('')
  }

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Notifications Management"
        title="Send targeted messages to users"
        description="Compose announcements for task updates, account alerts, and operational notices."
        action={<button className="primary-button" type="button"><Icon name="notification" /> Compose notification</button>}
      />

      <section className="two-column-grid">
        <Panel title="Composer" subtitle="Draft and target notifications">
          <form className="form-card" onSubmit={sendNotification}>
            <label>Audience<select value={audience} onChange={(event) => setAudience(event.target.value)}><option>Admins</option><option>Users</option></select></label>
            <label>Channel<select value={channel} onChange={(event) => setChannel(event.target.value)}><option>In-app</option><option>Push</option><option>Email</option></select></label>
            <label>Title<input type="text" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Task update for Lahore users" /></label>
            <label>Message<textarea rows="5" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write the notification body here..." /></label>
            <div className="form-actions">
              <button className="ghost-button" type="button">Save draft</button>
              <button className="primary-button" type="submit">Send now</button>
            </div>
          </form>
        </Panel>

        <Panel
          title="Recent notifications"
          subtitle="Delivery log and message history"
          action={(
            <div className="panel-actions">
              <button className={`text-button ${viewFilter === 'all' ? 'active' : ''}`} type="button" onClick={() => setViewFilter('all')}>All</button>
              <button className={`text-button ${viewFilter === 'unread' ? 'active' : ''}`} type="button" onClick={() => setViewFilter('unread')}>Unread</button>
            </div>
          )}
        >
          <div className="notification-list">
            {visibleNotifications.map((item) => (
              <article key={item.id} className={`notification-card ${item.isRead ? 'is-read' : ''}`}>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
                <div className="notification-meta">
                  <span>{item.audienceLabel}</span>
                  <span>{item.channelLabel}</span>
                  <span>{item.timestamp}</span>
                  <Badge tone={mapStatusTone(item.isRead ? 'read' : 'pending')}>{item.isRead ? 'Read' : 'Unread'}</Badge>
                </div>
                <div className="form-actions">
                  <button className="text-button" type="button" onClick={() => actions.markNotificationRead(item.id)}>Mark read</button>
                </div>
              </article>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  )
}

function formatDateTime(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}