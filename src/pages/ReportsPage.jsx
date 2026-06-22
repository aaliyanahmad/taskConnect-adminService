import React, { useMemo } from 'react'
import { Panel, SectionHeader } from '../components/PageCommon'
import { BarChartCard } from '../components/ChartCards'
import { Icon } from '../components/Icon'
import { useAdmin } from '../hooks/useAdmin'

export function ReportsPage() {
  const { state } = useAdmin()

  const revenueTrend = useMemo(() => buildMonthlySeries(state.walletTransactions, (row) => Number(row.amount || 0)), [state.walletTransactions])

  const reportCards = useMemo(() => {
    const completedTasks = state.requests.filter((task) => String(task.status || '').toLowerCase() === 'completed').length
    const totalRevenue = state.walletTransactions.reduce((sum, row) => sum + Number(row.amount || 0), 0)
    const activeUsers = state.users.filter((user) => user.is_online).length
    return [
      { label: 'Request report', value: `${completedTasks} completed this month` },
      { label: 'Revenue report', value: formatCurrency(totalRevenue, 'PKR') },
      { label: 'User activity', value: `${activeUsers} active users online` },
      { label: 'Provider performance', value: `${state.users.filter((user) => ['tasker', 'both'].includes(String(user.role))).length} active taskers` },
    ]
  }, [state.requests, state.walletTransactions, state.users])

  const summaryHighlights = useMemo(() => (
    [
      { label: 'Open request queue', value: state.requests.filter((task) => !['completed', 'cancelled'].includes(String(task.status || '').toLowerCase())).length },
      { label: 'Open support tickets', value: state.supportTickets.filter((ticket) => String(ticket.status || '').toLowerCase() === 'open').length },
      { label: 'Pending refunds', value: state.walletTransactions.filter((row) => String(row.status || '').toLowerCase() === 'refunded').length },
      { label: 'Unread notifications', value: state.notifications.filter((item) => !(item.read ?? item.is_read)).length },
    ]
  ), [state.requests, state.supportTickets, state.walletTransactions, state.notifications])

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Reports"
        title="Generate request, revenue, and activity reports"
        description="Create exports for operational reporting, finance tracking, and platform analytics."
        action={<button className="primary-button" type="button"><Icon name="report" /> Download report</button>}
      />

      <section className="report-grid">
        {reportCards.map((card) => (
          <article key={card.label} className="report-card">
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </article>
        ))}
      </section>

      <section className="two-column-grid">
        <BarChartCard title="Revenue report" subtitle="Performance over the last eight months" points={revenueTrend} accent="#f97316" />

        <Panel title="User activity report" subtitle="Operational snapshot for the admin team">
          <div className="snapshot-list">
            {summaryHighlights.map((item) => (
              <div key={item.label} className="snapshot-item">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  )
}

function buildMonthlySeries(rows, valueAccessor) {
  const months = []
  const now = new Date()
  for (let i = 7; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short' }),
      value: 0,
    })
  }

  const buckets = new Map(months.map((month) => [month.key, month]))
  rows.forEach((row) => {
    const raw = row.created_at || row.createdAt || row.completed_at
    if (!raw) return
    const parsed = new Date(raw)
    if (Number.isNaN(parsed.getTime())) return
    const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`
    const bucket = buckets.get(key)
    if (!bucket) return
    bucket.value += Number(valueAccessor(row) || 0)
  })

  return months.map((month) => ({ label: month.label, value: month.value }))
}

function formatCurrency(amount, currency) {
  const numeric = Number(amount)
  if (Number.isNaN(numeric)) return `${currency} 0`
  return `${currency} ${numeric.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}