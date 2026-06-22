import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../services/supabaseClient'
import { Badge, EmptyState, Modal, Panel, SectionHeader } from '../components/PageCommon'
import { BarChartCard, DonutChartCard, LineChartCard } from '../components/ChartCards'
import { Icon } from '../components/Icon'
import './dashboard.css'

const cardColors = {
  blue: '#2447d8',
  teal: '#0ea5a4',
  amber: '#f59e0b',
  green: '#22c55e',
  rose: '#e11d48',
  violet: '#7c3aed',
}

const statusOrder = ['open', 'assigned', 'in_progress', 'completed', 'cancelled']
const urgencyOrder = ['urgent', 'asap', 'flexible']

function toTitleCase(value) {
  return String(value || '')
    .replace(/[_-]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function isValidDate(value) {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

function formatRelativeTime(value) {
  const date = isValidDate(value)
  if (!date) {
    return 'Recently'
  }

  const diffMinutes = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000))
  if (diffMinutes < 60) return `${diffMinutes} min ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`

  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
}

function getRecordTimestamp(record) {
  return record.created_at || record.sent_at || record.submitted_at || record.submittedAt || record.updated_at || record.updatedAt || record.time || null
}

function buildMonthlySeries(rows, monthsBack = 6) {
  const now = new Date()
  const months = []

  for (let index = monthsBack - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1)
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short' }),
      value: 0,
    })
  }

  rows.forEach((row) => {
    const date = isValidDate(row.created_at)
    if (!date) return
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const target = months.find((month) => month.key === key)
    if (target) {
      target.value += 1
    }
  })

  return months.map(({ label, value }) => ({ label, value }))
}

function buildBreakdown(rows, values, colors, fallbackField) {
  return values.map((value) => ({
    label: toTitleCase(value),
    value: rows.filter((row) => String(row[fallbackField]).toLowerCase() === value).length,
    color: colors[value],
  }))
}

function firstValue(record, keys) {
  for (const key of keys) {
    const value = record?.[key]
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value
    }
  }

  return ''
}

function formatFieldValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

function formatTaskDisplayId(record) {
  const raw = firstValue(record, ['task_number', 'task_code', 'task_id', 'reference_id', 'id'])
  const value = String(raw || '').trim()
  if (!value) {
    return '—'
  }

  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    return `TASK-${value.slice(0, 8)}`
  }

  return value
}

function buildDashboardLink(card) {
  if (!card) {
    return '#dashboard'
  }

  if (card.kind === 'task') {
    const params = new URLSearchParams()
    if (card.filter === 'urgent') {
      params.set('urgency', 'urgent')
    } else if (card.filter) {
      params.set('status', card.filter)
    }
    const query = params.toString()
    return query ? `#all-tasks?${query}` : '#all-tasks'
  }

  if (card.kind === 'user') {
    const params = new URLSearchParams()
    params.set('tab', 'profiles')
    if (card.filter === 'pending') {
      params.set('status', 'Pending')
    }
    return `#users?${params.toString()}`
  }

  if (card.kind === 'cnic') {
    const params = new URLSearchParams()
    params.set('tab', 'verification')
    if (card.filter === 'pending') {
      params.set('verificationStatus', 'Pending')
    }
    return `#users?${params.toString()}`
  }

  if (card.kind === 'notification') {
    const params = new URLSearchParams()
    if (card.filter === 'unread') {
      params.set('filter', 'unread')
    }
    const query = params.toString()
    return query ? `#notifications?${query}` : '#notifications'
  }

  return '#dashboard'
}

function createInitialStats() {
  return {
    counts: {
      totalTasks: 0,
      pendingTasks: 0,
      activeTasks: 0,
      cancelledTasks: 0,
      completedTasks: 0,
      openTasks: 0,
      priorityTasks: 0,
        userApprovals: 0,
      biometricPending: 0,
      unreadNotifications: 0,
    },
    taskTrend: [],
    taskStatusBreakdown: [],
    priorityBreakdown: [],
    cnicStatusBreakdown: [],
    recentActivity: [],
  }
}

export function DashboardPage() {
  const [stats, setStats] = useState(createInitialStats())
  const [selectedFilter, setSelectedFilter] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState({ stats: true, tasks: false })
  const [error, setError] = useState('')

  const fetchTasks = useCallback(async (status) => {
    let query = supabase.from('tasks').select('*')

    if (status === 'open') {
      query = query.not('status', 'in', '(completed,cancelled)')
    } else if (status === 'assigned' || status === 'in_progress' || status === 'completed' || status === 'cancelled') {
      query = query.eq('status', status)
    } else if (status === 'urgent') {
      query = query.eq('urgency', 'urgent')
    }

    const { data, error: fetchError } = await query.order('created_at', { ascending: false })

    if (fetchError) {
      throw fetchError
    }

    return data ?? []
  }, [])

  const fetchDashboardStats = useCallback(async () => {
    setLoading((current) => ({ ...current, stats: true }))
    setError('')

    try {
      const [tasksResult, profilesResult, documentsResult, notificationsResult] = await Promise.all([
        supabase.from('tasks').select('*'),
        supabase.from('profiles').select('*'),
        supabase.from('user_documents').select('*'),
        supabase.from('notifications').select('*'),
      ])

      if (tasksResult.error) throw tasksResult.error
      if (profilesResult.error) throw profilesResult.error
      if (documentsResult.error) throw documentsResult.error
      if (notificationsResult.error) throw notificationsResult.error

      const taskRows = tasksResult.data ?? []
      const profileRows = profilesResult.data ?? []
      const documentRows = documentsResult.data ?? []
      const notificationRows = notificationsResult.data ?? []

      const pendingTasks = taskRows.filter((row) => row.status === 'open').length
      const activeTasks = taskRows.filter((row) => row.status === 'in_progress').length
      const completedTasks = taskRows.filter((row) => row.status === 'completed').length
      const cancelledTasks = taskRows.filter((row) => row.status === 'cancelled').length
      const openTasks = taskRows.filter((row) => !['completed', 'cancelled'].includes(row.status)).length
      const priorityTasks = taskRows.filter((row) => row.urgency === 'urgent').length
      const userApprovals = profileRows.filter((row) => ['pending', 'review', 'verifying', 'unverified'].includes(String(row.v_status || '').toLowerCase()) || row.is_verified === false).length
      const biometricPending = documentRows.filter((row) => row.submitted_at && !row.rejection_reason).length
      const unreadNotifications = notificationRows.filter((row) => !row.is_read).length

      const profileById = profileRows.reduce((acc, row) => {
        acc[row.id] = row
        return acc
      }, {})

      const taskStatusBreakdown = buildBreakdown(taskRows, statusOrder, {
        open: cardColors.amber,
        assigned: cardColors.violet,
        in_progress: cardColors.blue,
        completed: cardColors.green,
        cancelled: cardColors.rose,
      }, 'status')

      const priorityBreakdown = buildBreakdown(taskRows, urgencyOrder, {
        urgent: cardColors.rose,
        asap: cardColors.teal,
        flexible: cardColors.violet,
      }, 'urgency')

      const approvedDocumentIds = new Set(
        documentRows
          .filter((row) => profileById[row.user_id]?.is_verified || String(profileById[row.user_id]?.v_status || '').toLowerCase() === 'verified')
          .map((row) => row.id)
      )

      const cnicStatusBreakdown = [
        { label: 'Pending', value: documentRows.filter((row) => row.submitted_at && !row.rejection_reason && !approvedDocumentIds.has(row.id)).length, color: cardColors.amber },
        { label: 'Approved', value: documentRows.filter((row) => approvedDocumentIds.has(row.id)).length, color: cardColors.green },
        { label: 'Rejected', value: documentRows.filter((row) => row.rejection_reason).length, color: cardColors.rose },
      ]

      const recentActivity = [
        ...taskRows
          .filter((row) => getRecordTimestamp(row))
          .slice()
          .sort((left, right) => new Date(getRecordTimestamp(right)).getTime() - new Date(getRecordTimestamp(left)).getTime())
          .slice(0, 2)
          .map((row) => ({
            id: `task-${row.id}`,
            title: row.title || row.id,
            body: `Task status set to ${toTitleCase(row.status)}.`,
            time: formatRelativeTime(getRecordTimestamp(row)),
          })),
        ...profileRows.slice(0, 1).map((row) => ({
          id: `profile-${row.id}`,
          title: row.full_name || 'User record',
          body: `Account status: ${toTitleCase(row.v_status || (row.is_verified ? 'verified' : 'unverified'))}.`,
          time: formatRelativeTime(getRecordTimestamp(row)),
        })),
        ...notificationRows.slice(0, 1).map((row) => ({
          id: `notification-${row.id}`,
          title: row.title || 'Notification',
          body: row.body || `Type: ${row.type || 'general'}`,
          time: formatRelativeTime(getRecordTimestamp(row)),
        })),
      ].slice(0, 4)

      setStats({
        counts: {
          totalTasks: taskRows.length,
          pendingTasks,
          activeTasks,
          cancelledTasks,
          completedTasks,
          openTasks,
          priorityTasks,
          userApprovals,
          biometricPending,
          unreadNotifications,
        },
        taskTrend: buildMonthlySeries(taskRows, 6),
        taskStatusBreakdown,
        priorityBreakdown,
        cnicStatusBreakdown,
        recentActivity,
      })
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Failed to load dashboard data.')
      setStats(createInitialStats())
    } finally {
      setLoading((current) => ({ ...current, stats: false }))
    }
  }, [])

  const fetchRelatedRecords = useCallback(async (card) => {
    if (card.kind === 'task') {
      return fetchTasks(card.filter)
    }

    if (card.kind === 'user') {
      let query = supabase.from('profiles').select('*')
      if (card.filter === 'pending') {
        query = query.or('v_status.eq.pending,v_status.eq.review,v_status.eq.verifying,v_status.eq.unverified,is_verified.eq.false')
      }
      const { data, error: fetchError } = await query.order('created_at', { ascending: false })
      if (fetchError) throw fetchError
      return data ?? []
    }

    if (card.kind === 'cnic') {
      let query = supabase.from('user_documents').select('*')
      if (card.filter === 'pending') {
        query = query.not('submitted_at', 'is', null).is('rejection_reason', null)
      }
      const { data, error: fetchError } = await query.order('submitted_at', { ascending: false })
      if (fetchError) throw fetchError
      const documents = data ?? []

      if (documents.length === 0) return []

      const userIds = documents.map((row) => row.user_id)
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, role, full_name, v_status, is_verified')
        .in('id', userIds)
      if (profileError) throw profileError

      const profilesById = (profiles ?? []).reduce((acc, row) => {
        acc[row.id] = row
        return acc
      }, {})

      return documents.map((row) => ({
        ...row,
        profile: profilesById[row.user_id],
      }))
    }

    if (card.kind === 'notification') {
      let query = supabase.from('notifications').select('*')
      if (card.filter === 'unread') {
        query = query.eq('is_read', false)
      }
      const { data, error: fetchError } = await query.order('created_at', { ascending: false })
      if (fetchError) throw fetchError
      return data ?? []
    }

    return []
  }, [fetchTasks])

  useEffect(() => {
    fetchDashboardStats()
  }, [fetchDashboardStats])

  const dashboardCards = useMemo(() => ([
    { key: 'total-tasks', title: 'Total Tasks', tone: 'blue', icon: 'request', note: 'All task records from Supabase', value: stats.counts.totalTasks, kind: 'task', filter: null },
    { key: 'pending-tasks', title: 'Open Tasks', tone: 'amber', icon: 'clock', note: 'Waiting for action', value: stats.counts.pendingTasks, kind: 'task', filter: 'open' },
    { key: 'active-tasks', title: 'Active Tasks', tone: 'teal', icon: 'trend', note: 'In progress right now', value: stats.counts.activeTasks, kind: 'task', filter: 'in_progress' },
    { key: 'cancelled-tasks', title: 'Cancelled Tasks', tone: 'rose', icon: 'close', note: 'Closed before completion', value: stats.counts.cancelledTasks, kind: 'task', filter: 'cancelled' },
    { key: 'completed-tasks', title: 'Completed Tasks', tone: 'green', icon: 'check', note: 'Finished successfully', value: stats.counts.completedTasks, kind: 'task', filter: 'completed' },
    { key: 'open-tasks', title: 'Open Tasks', tone: 'blue', icon: 'dashboard', note: 'Pending or active records', value: stats.counts.openTasks, kind: 'task', filter: 'open' },
    { key: 'priority-tasks', title: 'Urgent Tasks', tone: 'rose', icon: 'filter', note: 'Urgent queue', value: stats.counts.priorityTasks, kind: 'task', filter: 'urgent' },
    { key: 'user-approvals', title: 'User Approvals', tone: 'violet', icon: 'shield', note: 'Pending review rows', value: stats.counts.userApprovals, kind: 'user', filter: 'pending' },
    { key: 'biometric-pending', title: 'Document Review', tone: 'violet', icon: 'camera', note: 'CNIC submissions awaiting review', value: stats.counts.biometricPending, kind: 'cnic', filter: 'pending' },
    { key: 'notifications', title: 'Notifications', tone: 'amber', icon: 'bell', note: 'Unread alerts', value: stats.counts.unreadNotifications, kind: 'notification', filter: 'unread' },
  ]), [stats])

  const selectedCard = dashboardCards.find((card) => card.key === selectedFilter?.key) ?? null
  const showTaskInsights = selectedCard?.kind === 'task'
  const showOperationsSnapshot = Boolean(selectedCard)
  const showCnicStatus = selectedCard?.kind === 'cnic'
  const showActivityFeed = selectedCard?.kind === 'notification'

  async function handleCardClick(card) {
    setSelectedFilter(card)
    setLoading((current) => ({ ...current, tasks: true }))
    setTasks([])
    setError('')

    try {
      const records = await fetchRelatedRecords(card)
      setTasks(records)
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : `Failed to load ${card.title.toLowerCase()}.`)
    } finally {
      setLoading((current) => ({ ...current, tasks: false }))
    }
  }

  function renderSelectedResults() {
    if (!selectedCard) {
      return null
    }

    const isTaskView = selectedCard.kind === 'task'
    const isUserView = selectedCard.kind === 'user'
    const isCnicView = selectedCard.kind === 'cnic'
    const isNotificationView = selectedCard.kind === 'notification'

    const linkTarget = buildDashboardLink(selectedCard)

    return (
      <Panel
        title={selectedCard.title}
        subtitle={`Live records returned from Supabase for ${selectedCard.note.toLowerCase()}`}
        action={(
          <div className="panel-actions">
            <button
              className="ghost-button"
              type="button"
              onClick={() => {
                setSelectedFilter(null)
                window.location.hash = linkTarget
              }}
            >
              Open full page
            </button>
          </div>
        )}
      >
        {loading.tasks ? (
          <p>Loading records...</p>
        ) : error ? (
          <EmptyState
            title="Unable to load records"
            description={error}
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No matching records"
            description={`Supabase returned no rows for ${selectedCard.title.toLowerCase()}.`}
          />
        ) : (
          <div className="table-wrap compact-table">
            <table>
              <thead>
                <tr>
                  {isTaskView ? (
                    <>
                      <th>Task</th>
                      <th>Title</th>
                      <th>Status</th>
                      <th>Urgency</th>
                      <th>Created</th>
                    </>
                  ) : null}
                  {isUserView ? (
                    <>
                      <th>User</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Created</th>
                    </>
                  ) : null}
                  {isCnicView ? (
                    <>
                      <th>Name</th>
                      <th>CNIC</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Verification</th>
                    </>
                  ) : null}
                  {isNotificationView ? (
                    <>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Read</th>
                      <th>Time</th>
                    </>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {tasks.map((record) => (
                  <tr key={record.id}>
                    {isTaskView ? (
                      <>
                        <td>{formatTaskDisplayId(record)}</td>
                        <td>{record.title || 'Untitled task'}</td>
                        <td><Badge tone={record.status === 'completed' ? 'green' : record.status === 'open' ? 'amber' : record.status === 'cancelled' ? 'rose' : 'blue'}>{toTitleCase(record.status)}</Badge></td>
                        <td>{toTitleCase(record.urgency)}</td>
                        <td>{record.created_at ? new Date(record.created_at).toLocaleString() : '—'}</td>
                      </>
                    ) : null}
                    {isUserView ? (
                      <>
                        <td>{record.full_name || record.id}</td>
                        <td>{toTitleCase(record.role || 'User')}</td>
                        <td><Badge tone={String(record.v_status || '').toLowerCase() === 'verified' || record.is_verified ? 'green' : String(record.v_status || '').toLowerCase() === 'pending' ? 'amber' : 'rose'}>{toTitleCase(record.v_status || (record.is_verified ? 'verified' : 'unverified'))}</Badge></td>
                        <td>{record.created_at ? new Date(record.created_at).toLocaleString() : '—'}</td>
                      </>
                    ) : null}
                    {isCnicView ? (
                      <>
                        <td>{record.full_name_cnic || record.profile?.full_name || record.user_id}</td>
                        <td>{record.cnic_number}</td>
                        <td>{toTitleCase(record.profile?.role || 'User')}</td>
                        <td><Badge tone={record.rejection_reason ? 'rose' : record.submitted_at ? 'amber' : record.profile?.is_verified ? 'green' : 'blue'}>{record.rejection_reason ? 'Rejected' : record.profile?.is_verified ? 'Approved' : record.submitted_at ? 'Pending' : 'In progress'}</Badge></td>
                        <td><Badge tone={record.profile?.is_verified ? 'green' : 'amber'}>{record.profile?.is_verified ? 'Verified' : 'Pending'}</Badge></td>
                      </>
                    ) : null}
                    {isNotificationView ? (
                      <>
                        <td>{record.title}</td>
                        <td>{record.type || 'General'}</td>
                        <td><Badge tone={record.is_read ? 'green' : 'amber'}>{record.is_read ? 'Read' : 'Unread'}</Badge></td>
                        <td>{record.sent_at || record.created_at ? new Date(record.sent_at || record.created_at).toLocaleString() : '—'}</td>
                      </>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tasks[0] ? (
          <div className="snapshot-list" style={{ marginTop: '1rem' }}>
            {Object.entries(tasks[0]).slice(0, 8).map(([key, value]) => (
              <div key={`${selectedCard.key}-${key}`} className="snapshot-item">
                <span>{toTitleCase(key)}</span>
                <strong>{formatFieldValue(value)}</strong>
              </div>
            ))}
          </div>
        ) : null}
      </Panel>
    )
  }

  return (
    <div className="page-stack dashboard-page">
      <SectionHeader
        title="Dashboard Overview"
        description="Track live task, verification, and notification data from Supabase in one responsive workspace."
      />

      <section className="dashboard-hero">
        <div className="welcome-card">
          <span className="eyebrow">Welcome back</span>
          <h2>Here is today&apos;s operational snapshot</h2>
          <p>Monitor live activity, approvals, and alerts across the TaskConnect platform.</p>
          <div className="welcome-actions">
            <Badge tone="blue">Live sync enabled</Badge>
            <Badge tone="amber">{loading.stats ? 'Loading…' : `${stats.counts.openTasks} open tasks`}</Badge>
            <Badge tone="violet">{loading.stats ? 'Loading…' : `${stats.counts.userApprovals} user approvals`}</Badge>
          </div>
        </div>

        <div className="quick-stat-grid">
          {[
            { key: 'active-tasks', label: 'Active tasks', value: stats.counts.activeTasks },
            { key: 'completed-tasks', label: 'Completed', value: stats.counts.completedTasks },
            { key: 'biometric-pending', label: 'Document review', value: stats.counts.biometricPending },
            { key: 'notifications', label: 'Unread alerts', value: stats.counts.unreadNotifications },
          ].map((item) => {
            const card = dashboardCards.find((entry) => entry.key === item.key)
            const isActive = selectedCard?.key === item.key

            return (
              <div
                key={item.key}
                className={`quick-stat-card ${isActive ? 'is-active' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (card) {
                    handleCardClick(card)
                  }
                }}
                onKeyDown={(event) => {
                  if ((event.key === 'Enter' || event.key === ' ') && card) {
                    event.preventDefault()
                    handleCardClick(card)
                  }
                }}
              >
                <span>{item.label}</span>
                <strong>{loading.stats ? '—' : item.value}</strong>
              </div>
            )
          })}
        </div>
      </section>

      <section className="dashboard-section-heading">
        <div className="dashboard-section-title">
          <Icon name="dashboard" />
          <h2>Live metrics</h2>
        </div>
      </section>

      <section className="metric-grid">
        {dashboardCards.map((card) => {
          const isActive = selectedCard?.key === card.key
          const value = loading.stats ? 'Loading…' : String(card.value)

          return (
            <article
              key={card.key}
              className={`metric-card tone-${card.tone} ${isActive ? 'is-active' : ''}`}
              onClick={() => handleCardClick(card)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  handleCardClick(card)
                }
              }}
              role="button"
              tabIndex={0}
              aria-pressed={isActive}
              style={{
                cursor: 'pointer',
                transform: isActive ? 'translateY(-3px)' : 'none',
                boxShadow: isActive ? '0 22px 44px rgba(20, 35, 70, 0.12)' : undefined,
                borderColor: isActive ? cardColors[card.tone] : undefined,
              }}
            >
              <div className="metric-icon">
                <Icon name={card.icon} />
              </div>
              <div className="metric-copy">
                <span className="metric-title">{card.title}</span>
                <strong className="metric-value">{value}</strong>
                <span className="metric-note">{card.note}</span>
              </div>
            </article>
          )
        })}
      </section>

      {showTaskInsights ? (
        <section className="dashboard-grid two-column dashboard-charts">
          <LineChartCard title="Task trend" subtitle="Monthly task volume from live Supabase records" points={stats.taskTrend} accent="#2447d8" />
          <DonutChartCard title="Task status mix" subtitle="Current lifecycle state for live tasks" items={stats.taskStatusBreakdown} />
        </section>
      ) : null}

      {showTaskInsights || showOperationsSnapshot ? (
        <section className="dashboard-grid secondary-grid dashboard-summary-grid">
          {showTaskInsights ? (
            <BarChartCard title="Urgency distribution" subtitle="Open workload grouped by task urgency" points={stats.priorityBreakdown} accent="#f59e0b" />
          ) : null}

          {showOperationsSnapshot ? (
            <Panel title="Operations snapshot" subtitle="Quick flags from the current admin queue" className="snapshot-panel">
              <div className="snapshot-list">
                {[
                  { label: 'Open tasks', value: stats.counts.openTasks },
                  { label: 'User approvals', value: stats.counts.userApprovals },
                  { label: 'Biometric pending', value: stats.counts.biometricPending },
                  { label: 'Unread notifications', value: stats.counts.unreadNotifications },
                ].map((item) => (
                  <div key={item.label} className="snapshot-item">
                    <span>{item.label}</span>
                    <strong>{loading.stats ? 'Loading…' : item.value}</strong>
                  </div>
                ))}
              </div>

              <div className="category-pills">
                <Badge tone="blue">{loading.stats ? 'Loading live task data' : `${stats.counts.pendingTasks} open tasks`}</Badge>
                <Badge tone="green">{loading.stats ? 'Loading live task data' : `${stats.counts.activeTasks} active tasks`}</Badge>
                <Badge tone="amber">{loading.stats ? 'Loading live task data' : `${stats.counts.priorityTasks} urgent tasks`}</Badge>
              </div>
            </Panel>
          ) : null}
        </section>
      ) : null}

      {showCnicStatus || showActivityFeed ? (
        <section className="dashboard-grid secondary-grid">
          {showCnicStatus ? (
            <Panel title="CNIC status" subtitle="Verification mix from the local admin queue">
              <DonutChartCard title="CNIC status mix" subtitle="Document review state for current submissions" items={stats.cnicStatusBreakdown} />
            </Panel>
          ) : null}

          {showActivityFeed ? (
            <Panel title="Activity feed" subtitle="Latest operational activity">
              <div className="notification-list compact">
                {stats.recentActivity.map((item) => (
                  <article key={item.id} className="notification-card">
                    <strong>{item.title}</strong>
                    <p>{item.body}</p>
                    <div className="notification-meta"><span>{item.time}</span></div>
                  </article>
                ))}
              </div>
            </Panel>
          ) : null}
        </section>
      ) : null}

      <Modal
        open={Boolean(selectedCard)}
        title={selectedCard ? `${selectedCard.title} records` : 'Records'}
        onClose={() => setSelectedFilter(null)}
      >
        {selectedCard ? renderSelectedResults() : null}
      </Modal>
    </div>
  )
}