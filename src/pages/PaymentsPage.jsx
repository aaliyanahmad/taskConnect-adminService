import React, { useMemo, useState } from 'react'
import { Badge, Modal, Panel, SectionHeader } from '../components/PageCommon'
import { useAdmin } from '../hooks/useAdmin'

export function PaymentsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const walletLookup = useMemo(() => {
    const lookup = new Map()
    state.wallets.forEach((wallet) => {
      lookup.set(wallet.id, wallet)
    })
    return lookup
  }, [state.wallets])

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const methodLookup = useMemo(() => {
    const lookup = new Map()
    state.paymentMethods.forEach((method) => {
      lookup.set(method.id, method)
    })
    return lookup
  }, [state.paymentMethods])

  const transactions = useMemo(() => state.walletTransactions.map((txn) => {
    const wallet = walletLookup.get(txn.wallet_id)
    const owner = profileLookup.get(wallet?.user_id)
    const method = methodLookup.get(txn.payment_method_id)
    const currency = String(wallet?.currency || 'PKR').trim() || 'PKR'
    return {
      id: txn.id,
      reference: txn.reference_id || txn.gateway_ref || txn.id,
      taskId: txn.task_id || '—',
      userName: owner?.full_name || 'Unknown user',
      methodLabel: method?.display_name || method?.card_brand || method?.bank_name || 'Wallet',
      gateway: txn.gateway || '—',
      statusValue: String(txn.status || 'pending').toLowerCase(),
      statusLabel: toTitleCase(txn.status || 'pending'),
      amountLabel: formatCurrency(txn.amount, currency),
      createdAt: formatDateTime(txn.created_at),
      completedAt: txn.completed_at ? formatDateTime(txn.completed_at) : '—',
    }
  }), [state.walletTransactions, walletLookup, profileLookup, methodLookup])

  const stats = useMemo(() => {
    const completed = transactions.filter((row) => row.statusValue === 'completed' || row.statusValue === 'success').length
    const pending = transactions.filter((row) => row.statusValue === 'pending').length
    const refunded = transactions.filter((row) => row.statusValue === 'refunded').length
    return { total: transactions.length, completed, pending, refunded }
  }, [transactions])

  const selectedTransaction = transactions.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Payment Management"
        title="Transactions"
        description="Track revenue, refunds, and wallet activity from the central ledger."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Transactions</p></article>
        <article className="info-card"><strong>{stats.completed}</strong><p>Completed</p></article>
        <article className="info-card"><strong>{stats.pending}</strong><p>Pending</p></article>
        <article className="info-card"><strong>{stats.refunded}</strong><p>Refunded</p></article>
      </section>

      <Panel title="Transactions" subtitle="Latest wallet and payment events">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Task</th>
                <th>User</th>
                <th>Method</th>
                <th>Gateway</th>
                <th>Status</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((payment) => (
                <tr key={payment.id} onClick={() => setSelectedId(payment.id)}>
                  <td>{payment.reference}</td>
                  <td>{payment.taskId}</td>
                  <td>{payment.userName}</td>
                  <td>{payment.methodLabel}</td>
                  <td>{payment.gateway}</td>
                  <td><Badge tone={payment.statusValue === 'completed' ? 'green' : payment.statusValue === 'refunded' ? 'rose' : 'amber'}>{payment.statusLabel}</Badge></td>
                  <td>{payment.amountLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal open={Boolean(selectedTransaction)} title="Transaction details" onClose={() => setSelectedId(null)}>
        {selectedTransaction ? (
          <div className="modal-grid">
            <div><span>Reference</span><strong>{selectedTransaction.reference}</strong></div>
            <div><span>User</span><strong>{selectedTransaction.userName}</strong></div>
            <div><span>Method</span><strong>{selectedTransaction.methodLabel}</strong></div>
            <div><span>Status</span><strong>{selectedTransaction.statusLabel}</strong></div>
            <div><span>Amount</span><strong>{selectedTransaction.amountLabel}</strong></div>
            <div><span>Task</span><strong>{selectedTransaction.taskId}</strong></div>
            <div><span>Created</span><strong>{selectedTransaction.createdAt}</strong></div>
            <div><span>Completed</span><strong>{selectedTransaction.completedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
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

function formatCurrency(amount, currency) {
  if (amount === null || amount === undefined || amount === '') return '—'
  if (typeof amount === 'string' && isNaN(Number(amount))) return amount
  const numeric = Number(amount)
  if (Number.isNaN(numeric)) return String(amount)
  const label = currency || 'PKR'
  return `${label} ${numeric.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

function formatDateTime(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}