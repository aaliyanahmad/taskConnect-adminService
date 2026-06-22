import React, { useMemo } from 'react'
import { Badge, Panel, SectionHeader } from '../components/PageCommon'
import { useAdmin } from '../hooks/useAdmin'
import { mapStatusTone } from '../services/adminApi'

export function AllTasksPage() {
  const { state } = useAdmin()

  const taskLookup = useMemo(() => {
    const lookup = new Map()
    state.requests.forEach((task) => {
      lookup.set(task.id, task)
    })
    return lookup
  }, [state.requests])

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const offers = useMemo(() => state.taskOffers.map((offer) => {
    const task = taskLookup.get(offer.task_id)
    const tasker = profileLookup.get(offer.tasker_id)
    const statusValue = normalizeStatus(offer.status)
    const currency = String(task?.currency || 'PKR').trim() || 'PKR'
    const amountLabel = formatCurrency(offer.offer_amount, currency)

    return {
      id: offer.id,
      taskTitle: task?.title || task?.service || 'Untitled task',
      taskId: offer.task_id,
      taskerName: tasker?.full_name || 'Unknown tasker',
      amountLabel,
      statusValue,
      statusLabel: toTitleCase(statusValue.replace(/_/g, ' ')),
      createdAt: formatDateTime(offer.created_at),
      expiresAt: offer.expires_at ? formatDateTime(offer.expires_at) : '—',
      message: offer.message || 'No message provided.',
    }
  }), [state.taskOffers, taskLookup, profileLookup])

  const stats = useMemo(() => {
    const pending = offers.filter((offer) => offer.statusValue === 'pending').length
    const accepted = offers.filter((offer) => offer.statusValue === 'accepted').length
    const declined = offers.filter((offer) => ['declined', 'rejected'].includes(offer.statusValue)).length
    return {
      total: offers.length,
      pending,
      accepted,
      declined,
    }
  }, [offers])

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Task Marketplace"
        title="Task Offers"
        description="Review incoming offers, tasker responses, and expiry windows tied to open tasks."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Total offers</p></article>
        <article className="info-card"><strong>{stats.pending}</strong><p>Pending decisions</p></article>
        <article className="info-card"><strong>{stats.accepted}</strong><p>Accepted offers</p></article>
        <article className="info-card"><strong>{stats.declined}</strong><p>Declined offers</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Offer queue" subtitle="Latest task offers submitted by taskers">
          {offers.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Tasker</th>
                    <th>Offer</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((offer) => (
                    <tr key={offer.id}>
                      <td>
                        <strong>{offer.taskTitle}</strong>
                        <div>{offer.taskId}</div>
                      </td>
                      <td>{offer.taskerName}</td>
                      <td>{offer.amountLabel}</td>
                      <td><Badge tone={mapStatusTone(offer.statusValue)}>{offer.statusLabel}</Badge></td>
                      <td>{offer.createdAt}</td>
                      <td>{offer.expiresAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No task offers found yet.</p>
          )}
        </Panel>

        <Panel title="Offer notes" subtitle="Messages included with recent offers">
          {offers.length ? (
            <div className="snapshot-list">
              {offers.slice(0, 6).map((offer) => (
                <div key={`${offer.id}-note`} className="snapshot-item">
                  <span>{offer.taskerName}</span>
                  <strong>{offer.message}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p>No offer notes to display.</p>
          )}
        </Panel>
      </section>
    </div>
  )
}

function normalizeStatus(status) {
  const value = String(status || '').toLowerCase().replace(/\s+/g, '_')
  return value || 'pending'
}

function toTitleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

function formatCurrency(amount, currency) {
  if (amount === null || amount === undefined || amount === '') {
    return '—'
  }

  const numeric = Number(amount)
  if (Number.isNaN(numeric)) {
    return String(amount)
  }

  return `${currency} ${numeric.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

function formatDateTime(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}
