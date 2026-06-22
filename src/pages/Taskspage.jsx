import React, { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useAdmin } from '../hooks/useAdmin'

import './tasks.css'

export function TasksPage() {
  const { state } = useAdmin()
  const location = useLocation()

  const queryParams = new URLSearchParams(location.search)

  const filter = queryParams.get('filter')
  const value = queryParams.get('value')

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
    const assignedProfile = profileLookup.get(task.assigned_tasker_id)
    const rawStatus = String(task.status || '').toLowerCase()
    const rawUrgency = String(task.urgency || task.priority || '').toLowerCase()
    const currency = String(task.currency || 'PKR').trim() || 'PKR'
    const amount = task.final_amount ?? task.budget_amount
    const amountValue = Number.isFinite(Number(amount)) ? Number(amount) : null
    const formattedAmount = amountValue !== null
      ? `${currency} ${amountValue.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
      : (task.amount || '—')

    return {
      id: task.id,
      title: task.title || 'Untitled task',
      description: task.description || 'No description provided.',
      statusValue: rawStatus || 'unknown',
      statusLabel: toTitleCase(rawStatus || 'unknown'),
      urgencyValue: rawUrgency || 'flexible',
      urgencyLabel: toTitleCase(rawUrgency || 'flexible'),
      categoryLabel: task.category || category?.name || task.other_category || 'Uncategorized',
      amountLabel: formattedAmount,
      city: task.city || task.state || task.address || 'Not set',
      clientName: clientProfile?.full_name || task.requester || 'Unknown client',
      taskerName: assignedProfile?.full_name || 'Unassigned',
    }
  }), [state.requests, categoryLookup, profileLookup])

  let filteredTasks = [...normalizedTasks]

  // FILTERS
  if (filter === 'status') {
    filteredTasks = filteredTasks.filter(
      (task) => task.statusValue === String(value || '').toLowerCase()
    )
  }

  if (filter === 'priority' || filter === 'urgency') {
    filteredTasks = filteredTasks.filter(
      (task) => task.urgencyValue === String(value || '').toLowerCase()
    )
  }

  if (filter === 'open') {
    filteredTasks = filteredTasks.filter(
      (task) =>
        task.statusValue !== 'completed' &&
        task.statusValue !== 'cancelled'
    )
  }

  return (
    <div className="tasks-page">

      <div className="tasks-header">
        <h1>Tasks</h1>
        <p>Total Results: {filteredTasks.length}</p>
      </div>

      <div className="tasks-grid">
        {filteredTasks.map((task) => (
          <div className="task-card" key={task.id}>

            <div className="task-top">
              <h3>{task.title}</h3>
              <span className={`status ${task.statusValue.replace(/_/g, '-')}`}>
                {task.statusLabel}
              </span>
            </div>

            <p className="task-description">
              {task.description}
            </p>

            <div className="task-details">
              <span>
                <strong>Urgency:</strong> {task.urgencyLabel}
              </span>

              <span>
                <strong>Category:</strong> {task.categoryLabel}
              </span>
            </div>

            <div className="task-details">
              <span>
                <strong>Client:</strong> {task.clientName}
              </span>

              <span>
                <strong>Budget:</strong> {task.amountLabel}
              </span>
            </div>

            <div className="task-details">
              <span>
                <strong>City:</strong> {task.city}
              </span>

              <span>
                <strong>Tasker:</strong> {task.taskerName}
              </span>
            </div>

          </div>
        ))}
      </div>

    </div>
  )
}

function toTitleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}