import React, { useEffect, useMemo, useState } from 'react'
import { Badge, Panel, Pagination, SectionHeader, Toolbar } from '../components/PageCommon'
import { Modal } from '../components/Modal'
import { useAdmin } from '../hooks/useAdmin'
import { mapStatusTone } from '../services/adminApi'
import { Icon } from '../components/Icon'

const emptyRequest = {
  requester: '',
  service: 'Electrical',
  city: '',
  providerId: '',
  provider: '',
  status: 'Pending',
  priority: 'Normal',
  amount: '',
  scheduled: '',
  notes: '',
}

export function TaskManagementPage() {
  const { state, actions } = useAdmin()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [urgencyFilter, setUrgencyFilter] = useState('All')
  const [selectedId, setSelectedId] = useState(state.requests[0]?.id ?? '')
  const [form, setForm] = useState(emptyRequest)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [page, setPage] = useState(1)
  const pageSize = 4

  const categoryLookup = useMemo(() => {
    const lookup = new Map()
    state.categories.forEach((category) => {
      lookup.set(category.id, category)
    })
    return lookup
  }, [state.categories])

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((user) => {
      lookup.set(user.id, user)
    })
    return lookup
  }, [state.users])

  const normalizedTasks = useMemo(() => state.requests.map((task) => {
    const category = categoryLookup.get(task.category_id)
    const clientProfile = profileLookup.get(task.client_id)
    const taskerProfile = profileLookup.get(task.assigned_tasker_id)
    const statusValue = normalizeStatus(task.status)
    const statusLabel = toTitleCase(statusValue.replace(/_/g, ' '))
    const urgencyValue = String(task.urgency || task.priority || '').toLowerCase() || 'flexible'
    const urgencyLabel = toTitleCase(urgencyValue)
    const currency = String(task.currency || 'PKR').trim() || 'PKR'
    const amount = task.final_amount ?? task.budget_amount ?? task.amount
    const amountLabel = formatCurrency(amount, currency)
    const scheduleLabel = resolveScheduleLabel(task)

    return {
      id: task.id,
      title: task.title || task.service || 'Untitled task',
      clientName: task.requester || clientProfile?.full_name || 'Unknown client',
      taskerName: task.provider || taskerProfile?.full_name || 'Unassigned',
      categoryLabel: task.service || task.category || category?.name || task.other_category || 'Uncategorized',
      statusValue,
      statusLabel,
      urgencyValue,
      urgencyLabel,
      scheduleLabel,
      amountLabel,
      city: task.city || task.state || task.address || 'Not set',
      createdAt: task.created_at || task.createdAt,
      updatedAt: task.updated_at || task.updatedAt,
      timeline: buildTimeline(task, statusLabel),
      raw: task,
    }
  }), [state.requests, categoryLookup, profileLookup])

  const statusOptions = [
    { label: 'All', value: 'All' },
    { label: 'Open', value: 'open' },
    { label: 'Assigned', value: 'assigned' },
    { label: 'In Progress', value: 'in_progress' },
    { label: 'Completed', value: 'completed' },
    { label: 'Cancelled', value: 'cancelled' },
  ]

  const urgencyOptions = [
    { label: 'All', value: 'All' },
    { label: 'Urgent', value: 'urgent' },
    { label: 'ASAP', value: 'asap' },
    { label: 'Flexible', value: 'flexible' },
  ]

  useEffect(() => {
    const applyHashFilters = () => {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '')
      const statusParam = params.get('status')
      const urgencyParam = params.get('urgency')
      const queryParam = params.get('query')

      const allowedStatuses = statusOptions.map((option) => option.value)
      const allowedUrgencies = urgencyOptions.map((option) => option.value)

      setStatusFilter(allowedStatuses.includes(statusParam) ? statusParam : 'All')
      setUrgencyFilter(allowedUrgencies.includes(urgencyParam) ? urgencyParam : 'All')
      setQuery(queryParam ? String(queryParam) : '')
      setPage(1)
    }

    applyHashFilters()
    window.addEventListener('hashchange', applyHashFilters)
    return () => window.removeEventListener('hashchange', applyHashFilters)
  }, [])

  const filteredTasks = useMemo(() => normalizedTasks.filter((task) => {
    const matchesQuery = [
      task.id,
      task.title,
      task.clientName,
      task.taskerName,
      task.categoryLabel,
      task.urgencyLabel,
      task.city,
    ].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'All' || task.statusValue === statusFilter
    const matchesUrgency = urgencyFilter === 'All' || task.urgencyValue === urgencyFilter
    return matchesQuery && matchesStatus && matchesUrgency
  }), [query, statusFilter, urgencyFilter, normalizedTasks])

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize))
  const paginatedRequests = filteredTasks.slice((page - 1) * pageSize, page * pageSize)

  const selectedRequest = filteredTasks.find((t) => t.id === selectedId) ?? filteredTasks[0] ?? normalizedTasks[0]

  function startEdit(item) {
    setShowCreateForm(true)
    setEditingId(item.id)
    setSelectedId(item.id)
    setForm({
      requester: item.requester,
      service: item.service,
      city: item.city,
      providerId: item.providerId,
      provider: item.provider,
      status: item.status,
      priority: item.priority,
      amount: item.amount,
      scheduled: item.scheduled,
      notes: item.notes,
    })
  }

  async function updateTaskStatus(id, status) {
    await actions.updateRequest(id, {
      status,
      timelineNote: `Task marked ${status.toLowerCase()} by admin.`,
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (editingId) {
      await actions.updateRequest(editingId, form)
    } else {
      const created = await actions.createRequest(form)
      setSelectedId(created.id)
    }
    setEditingId(null)
    setForm(emptyRequest)
    setShowCreateForm(false)
    setPage(1)
  }

  async function handleDelete(id) {
    await actions.deleteRequest(id)
    if (selectedId === id) {
      setSelectedId(state.requests[0]?.id ?? '')
    }
  }

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Task Management"
        title="Manage task lifecycle from creation to completion"
        description="Review, update, and close tasks while keeping status changes synced through admin state actions."
        action={<button className="primary-button" type="button" onClick={() => { setShowCreateForm(true); setEditingId(null); setForm(emptyRequest) }}><Icon name="plus" /> Add New Task</button>}
      />

      <Panel title="Task workflow" subtitle="Search, filter, edit, and review task history">
        <Toolbar>
          <label className="toolbar-field">
            <span>Search</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search task, user, assignee or city" />
          </label>
          <label className="toolbar-field select-field">
            <span>Status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
          <label className="toolbar-field select-field">
            <span>Urgency</span>
            <select value={urgencyFilter} onChange={(event) => setUrgencyFilter(event.target.value)}>
              {urgencyOptions.map((urgency) => <option key={urgency.value} value={urgency.value}>{urgency.label}</option>)}
            </select>
          </label>
        </Toolbar>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>User</th>
                <th>Assignee</th>
                <th>Service</th>
                <th>Status</th>
                <th>Scheduled</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRequests.map((req) => (
                <tr key={req.id} className={req.id === selectedId ? 'is-selected' : ''} onClick={() => setSelectedId(req.id)}>
                  <td>{req.title}</td>
                  <td>{req.clientName}</td>
                  <td>{req.taskerName}</td>
                  <td>{req.categoryLabel}</td>
                  <td><Badge tone={mapStatusTone(req.statusValue)}>{req.statusLabel}</Badge></td>
                  <td>{req.scheduleLabel}</td>
                  <td>{req.amountLabel}</td>
                  <td>
                    <div className="row-actions">
                      <button className="text-button" type="button" onClick={(event) => { event.stopPropagation(); updateTaskStatus(req.id, 'open') }}>Open</button>
                      <button className="text-button" type="button" onClick={(event) => { event.stopPropagation(); updateTaskStatus(req.id, 'in_progress') }}>In progress</button>
                      <button className="text-button" type="button" onClick={(event) => { event.stopPropagation(); updateTaskStatus(req.id, 'completed') }}>Complete</button>
                      <button className="text-button" type="button" onClick={(event) => { event.stopPropagation(); startEdit(req.raw) }}>Edit</button>
                      <button className="text-button danger" type="button" onClick={(event) => { event.stopPropagation(); handleDelete(req.id) }}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </Panel>

      <section className="two-column-grid">
        <Panel title="Task creation" subtitle="Open the creation form whenever you need to add a new task">
          <p>Use the Add New Task button to create requests with assignees, schedule, and notes.</p>
          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button className="ghost-button" type="button" onClick={() => { setShowCreateForm(true); setEditingId(null); setForm(emptyRequest) }}>Open form</button>
          </div>
        </Panel>

        <Panel title="Task timeline" subtitle="View the current task history and assignment log">
          {selectedRequest ? (
            <div className="task-detail">
              <div className="detail-top">
                <div>
                  <strong>{selectedRequest.title}</strong>
                  <p>{selectedRequest.clientName} · {selectedRequest.categoryLabel}</p>
                </div>
                <button className="ghost-button" type="button" onClick={() => setDetailOpen(true)}>Preview</button>
                <button className="ghost-button" type="button" onClick={() => updateTaskStatus(selectedRequest.id, 'open')}>Open</button>
                <button className="ghost-button" type="button" onClick={() => updateTaskStatus(selectedRequest.id, 'assigned')}>Assign</button>
                <button className="ghost-button" type="button" onClick={() => updateTaskStatus(selectedRequest.id, 'in_progress')}>In progress</button>
                <button className="ghost-button" type="button" onClick={() => updateTaskStatus(selectedRequest.id, 'completed')}>Complete</button>
                <button className="ghost-button" type="button" onClick={() => updateTaskStatus(selectedRequest.id, 'cancelled')}>Cancel</button>
              </div>
              <div className="snapshot-list">
                <div className="snapshot-item"><span>Status</span><strong><Badge tone={mapStatusTone(selectedRequest.statusValue)}>{selectedRequest.statusLabel}</Badge></strong></div>
                <div className="snapshot-item"><span>Assignee</span><strong>{selectedRequest.taskerName}</strong></div>
                <div className="snapshot-item"><span>Urgency</span><strong>{selectedRequest.urgencyLabel}</strong></div>
                <div className="snapshot-item"><span>City</span><strong>{selectedRequest.city}</strong></div>
              </div>
              <div className="timeline-list">
                {selectedRequest.timeline.map((item) => (
                  <div key={`${selectedRequest.id}-${item.time}-${item.note}`} className="timeline-item">
                    <span>{item.time}</span>
                    <p>{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : <p>No task selected.</p>}
        </Panel>
      </section>

      <Modal open={detailOpen} title="Task details" onClose={() => setDetailOpen(false)}>
        {selectedRequest ? (
          <div className="modal-grid">
            <div><span>Task</span><strong>{selectedRequest.title}</strong></div>
            <div><span>Client</span><strong>{selectedRequest.clientName}</strong></div>
            <div><span>Tasker</span><strong>{selectedRequest.taskerName}</strong></div>
            <div><span>Status</span><strong>{selectedRequest.statusLabel}</strong></div>
            <div><span>Scheduled</span><strong>{selectedRequest.scheduleLabel}</strong></div>
            <div><span>Created</span><strong>{formatDateTime(selectedRequest.createdAt)}</strong></div>
            <div><span>Updated</span><strong>{formatDateTime(selectedRequest.updatedAt)}</strong></div>
          </div>
        ) : null}
      </Modal>

      <Modal open={showCreateForm} title={editingId ? 'Edit Task' : 'Add New Task'} onClose={() => { setEditingId(null); setShowCreateForm(false); setForm(emptyRequest) }}>
        <form className="form-card" onSubmit={handleSubmit}>
          <label>User<input required value={form.requester} onChange={(event) => setForm({ ...form, requester: event.target.value })} /></label>
          <label>Service<input required value={form.service} onChange={(event) => setForm({ ...form, service: event.target.value })} /></label>
          <label>City<input required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label>
          <label>
            Assignee
            <select
              value={form.providerId}
              onChange={(event) => {
                const selectedProvider = state.providers.find((provider) => provider.id === event.target.value)
                setForm({
                  ...form,
                  providerId: event.target.value,
                  provider: selectedProvider?.name ?? '',
                })
              }}
            >
              <option value="">Unassigned</option>
              {state.providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name} · {provider.category}</option>)}
            </select>
          </label>
          <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{['Pending', 'Active', 'Completed', 'Cancelled'].map((status) => <option key={status}>{status}</option>)}</select></label>
          <label>Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{['Low', 'Normal', 'High'].map((priority) => <option key={priority}>{priority}</option>)}</select></label>
          <label>Amount<input required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></label>
          <label>Scheduled<input required value={form.scheduled} onChange={(event) => setForm({ ...form, scheduled: event.target.value })} /></label>
          <label>Notes<textarea rows="4" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          <div className="form-actions">
            <button className="ghost-button" type="button" onClick={() => { setEditingId(null); setShowCreateForm(false); setForm(emptyRequest) }}>Cancel</button>
            <button className="primary-button" type="submit">{editingId ? 'Update Task' : 'Create Task'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function normalizeStatus(status) {
  const value = String(status || '').toLowerCase().replace(/\s+/g, '_')
  if (!value) return 'unknown'
  if (value === 'pending') return 'open'
  if (value === 'active') return 'in_progress'
  return value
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

  if (typeof amount === 'string' && isNaN(Number(amount))) {
    return amount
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

function resolveScheduleLabel(task) {
  if (task.scheduled) return task.scheduled
  if (task.scheduled_at) return formatDateTime(task.scheduled_at)
  return 'Not scheduled'
}

function buildTimeline(task, statusLabel) {
  if (Array.isArray(task.timeline) && task.timeline.length) {
    return task.timeline
  }

  const timeline = []
  if (task.created_at || task.createdAt) {
    timeline.push({ time: formatDateTime(task.created_at || task.createdAt), note: 'Task created.' })
  }
  if (task.updated_at || task.updatedAt) {
    timeline.push({ time: formatDateTime(task.updated_at || task.updatedAt), note: 'Task updated.' })
  }
  if (statusLabel && statusLabel !== 'Unknown') {
    timeline.push({ time: 'Status', note: `Current status: ${statusLabel}.` })
  }
  return timeline
}
