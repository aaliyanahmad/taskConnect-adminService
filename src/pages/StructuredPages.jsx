import React, { useEffect, useMemo, useState } from 'react'
import { Badge, Modal, Panel, SectionHeader } from '../components/PageCommon'
import { BarChartCard, DonutChartCard, LineChartCard } from '../components/ChartCards'
import { useAdmin } from '../hooks/useAdmin'

function HighlightGrid({ items }) {
  return (
    <section className="info-grid">
      {items.map((item) => (
        <article key={item.label} className="info-card">
          <strong>{item.value}</strong>
          <p>{item.label}</p>
        </article>
      ))}
    </section>
  )
}

function SnapshotItems({ items }) {
  return (
    <div className="snapshot-list">
      {items.map((item) => (
        <div key={item.label} className="snapshot-item">
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  )
}

function createFeaturePage({ eyebrow, title, description, highlights, primaryPanel, secondaryPanel, action }) {
  return function FeaturePage() {
    return (
      <div className="page-stack">
        <SectionHeader eyebrow={eyebrow} title={title} description={description} action={action} />
        <HighlightGrid items={highlights} />
        <section className="two-column-grid">
          <Panel title={primaryPanel.title} subtitle={primaryPanel.subtitle}>
            <SnapshotItems items={primaryPanel.items} />
            {primaryPanel.footer ? <p className="panel-footnote">{primaryPanel.footer}</p> : null}
          </Panel>
          <Panel title={secondaryPanel.title} subtitle={secondaryPanel.subtitle}>
            <SnapshotItems items={secondaryPanel.items} />
            {secondaryPanel.footer ? <p className="panel-footnote">{secondaryPanel.footer}</p> : null}
          </Panel>
        </section>
      </div>
    )
  }
}

export function BlockedUsersPage() {
  const { state, actions } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    actions.refreshBlockedUsers?.()
  }, [actions.refreshBlockedUsers])

  const profileMap = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const records = useMemo(() => (state.blockedUsers || []).map((row) => ({
    id: row.id,
    reason: row.reason || '—',
    blockedAt: formatDateTime(row.created_at),
    blockedAtRaw: row.created_at,
    blocker: profileMap.get(row.blocker_id),
    blocked: profileMap.get(row.blocked_id),
  })), [state.blockedUsers, profileMap])

  const stats = useMemo(() => {
    const uniqueBlocked = new Set(records.map((row) => row.blocked?.id)).size
    const recent = records.filter((row) => {
      const parsed = parseDate(row.blockedAtRaw)
      return parsed ? isWithinDays(parsed, 7) : false
    }).length
    return { total: records.length, uniqueBlocked, recent }
  }, [records])

  const selectedRecord = records.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="User Management"
        title="Blocked Users"
        description="Review suspended accounts, handle appeals, and restore access when moderation is complete."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Blocked accounts</p></article>
        <article className="info-card"><strong>{stats.uniqueBlocked}</strong><p>Unique users</p></article>
        <article className="info-card"><strong>{stats.recent}</strong><p>Blocked this week</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Moderation queue" subtitle="Accounts currently under restriction">
          {state.loading ? <p>Loading blocked users...</p> : null}
          {state.error ? <p>{state.error}</p> : null}
          {!state.loading && !state.error && records.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Blocked user</th>
                    <th>Blocked by</th>
                    <th>Reason</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.blocked?.full_name || 'Unknown user'}</td>
                      <td>{row.blocker?.full_name || 'Unknown user'}</td>
                      <td>{row.reason}</td>
                      <td>{row.blockedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {!state.loading && !state.error && !records.length ? <p>No blocked users found yet.</p> : null}
        </Panel>

        <Panel title="Common actions" subtitle="What admins usually do here">
          <SnapshotItems
            items={[
              { label: 'Reactivate', value: 'Restore access after review' },
              { label: 'Escalate', value: 'Send to trust and safety' },
              { label: 'Document', value: 'Record the block reason' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedRecord)} title="Blocked user details" onClose={() => setSelectedId(null)}>
        {selectedRecord ? (
          <div className="modal-grid">
            <div><span>Blocked user</span><strong>{selectedRecord.blocked?.full_name || 'Unknown user'}</strong></div>
            <div><span>Phone</span><strong>{selectedRecord.blocked?.phone || '—'}</strong></div>
            <div><span>Role</span><strong>{toTitleCase(selectedRecord.blocked?.role || 'client')}</strong></div>
            <div><span>Blocked by</span><strong>{selectedRecord.blocker?.full_name || 'Unknown user'}</strong></div>
            <div><span>Reason</span><strong>{selectedRecord.reason}</strong></div>
            <div><span>Blocked at</span><strong>{selectedRecord.blockedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function UserDocumentsPage() {
  const { state, actions } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    actions.refreshUserDocuments?.()
  }, [actions.refreshUserDocuments])

  const profileMap = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const documents = useMemo(() => (state.userDocuments || []).map((doc) => {
    const profile = profileMap.get(doc.user_id)
    const isVerified = Boolean(profile?.is_verified || String(profile?.v_status || '').toLowerCase() === 'verified')
    const status = doc.rejection_reason
      ? 'Rejected'
      : isVerified
        ? 'Approved'
        : 'Pending'

    return {
      id: doc.id,
      name: profile?.full_name || doc.full_name_cnic || 'Unknown user',
      phone: profile?.phone || '—',
      city: profile?.city || '—',
      role: profile?.role || 'client',
      cnic: doc.cnic_number || '—',
      status,
      issueDate: doc.issue_date ? formatDateTime(doc.issue_date) : '—',
      expiryDate: doc.expiry_date ? formatDateTime(doc.expiry_date) : '—',
      submittedAt: doc.submitted_at ? formatDateTime(doc.submitted_at) : '—',
      rejectionReason: doc.rejection_reason || '—',
      frontUrl: doc.cnic_front_url || '—',
      backUrl: doc.cnic_back_url || '—',
      selfieUrl: doc.face_selfie_url || '—',
    }
  }), [state.userDocuments, profileMap])

  const stats = useMemo(() => ({
    total: documents.length,
    pending: documents.filter((doc) => doc.status === 'Pending').length,
    approved: documents.filter((doc) => doc.status === 'Approved').length,
    rejected: documents.filter((doc) => doc.status === 'Rejected').length,
  }), [documents])

  const selectedDocument = documents.find((doc) => doc.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="User Management"
        title="User Documents"
        description="Inspect verification files, document status, and the latest review history for each account."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Stored documents</p></article>
        <article className="info-card"><strong>{stats.pending}</strong><p>Pending reviews</p></article>
        <article className="info-card"><strong>{stats.approved}</strong><p>Verified files</p></article>
        <article className="info-card"><strong>{stats.rejected}</strong><p>Rejected</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Document inventory" subtitle="Identity and verification records">
          {state.loading ? <p>Loading documents...</p> : null}
          {state.error ? <p>{state.error}</p> : null}
          {!state.loading && !state.error && documents.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>CNIC</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Expiry</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc.id} onClick={() => setSelectedId(doc.id)}>
                      <td>{doc.name}</td>
                      <td>{doc.cnic}</td>
                      <td><Badge tone={doc.status === 'Approved' ? 'green' : doc.status === 'Rejected' ? 'rose' : 'amber'}>{doc.status}</Badge></td>
                      <td>{doc.submittedAt}</td>
                      <td>{doc.expiryDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {!state.loading && !state.error && !documents.length ? <p>No user documents found yet.</p> : null}
        </Panel>

        <Panel title="Review focus" subtitle="What to inspect first">
          <SnapshotItems
            items={[
              { label: 'Front and back images', value: 'Confirm legibility' },
              { label: 'Selfie match', value: 'Check biometric confidence' },
              { label: 'CNIC number', value: 'Compare against profile data' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedDocument)} title="Document details" onClose={() => setSelectedId(null)}>
        {selectedDocument ? (
          <div className="modal-grid">
            <div><span>User</span><strong>{selectedDocument.name}</strong></div>
            <div><span>Role</span><strong>{toTitleCase(selectedDocument.role)}</strong></div>
            <div><span>Phone</span><strong>{selectedDocument.phone}</strong></div>
            <div><span>City</span><strong>{selectedDocument.city}</strong></div>
            <div><span>CNIC</span><strong>{selectedDocument.cnic}</strong></div>
            <div><span>Status</span><strong>{selectedDocument.status}</strong></div>
            <div><span>Issue date</span><strong>{selectedDocument.issueDate}</strong></div>
            <div><span>Expiry date</span><strong>{selectedDocument.expiryDate}</strong></div>
            <div><span>Submitted</span><strong>{selectedDocument.submittedAt}</strong></div>
            <div><span>Rejection</span><strong>{selectedDocument.rejectionReason}</strong></div>
            <div><span>Front URL</span><strong>{selectedDocument.frontUrl}</strong></div>
            <div><span>Back URL</span><strong>{selectedDocument.backUrl}</strong></div>
            <div><span>Selfie URL</span><strong>{selectedDocument.selfieUrl}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function WalletTransactionsPage() {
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

  const transactionRows = useMemo(() => state.walletTransactions.map((txn) => {
    const wallet = walletLookup.get(txn.wallet_id)
    const owner = profileLookup.get(wallet?.user_id)
    const currency = String(wallet?.currency || 'PKR').trim() || 'PKR'
    return {
      id: txn.id,
      reference: txn.reference_id || txn.gateway_ref || txn.id,
      userName: owner?.full_name || 'Unknown user',
      statusValue: String(txn.status || 'pending').toLowerCase(),
      statusLabel: toTitleCase(txn.status || 'pending'),
      amountLabel: formatCurrency(txn.amount, currency),
      createdAt: formatDateTime(txn.created_at),
      completedAt: txn.completed_at ? formatDateTime(txn.completed_at) : '—',
    }
  }), [state.walletTransactions, walletLookup, profileLookup])

  const stats = useMemo(() => {
    const completed = transactionRows.filter((row) => row.statusValue === 'completed').length
    const pending = transactionRows.filter((row) => row.statusValue === 'pending').length
    return { total: transactionRows.length, completed, pending }
  }, [transactionRows])

  const selectedTransaction = transactionRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="User Management"
        title="Wallet Transactions"
        description="Track wallet activity tied to users, payouts, top-ups, and refunds."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Wallet events</p></article>
        <article className="info-card"><strong>{stats.completed}</strong><p>Completed moves</p></article>
        <article className="info-card"><strong>{stats.pending}</strong><p>Pending review</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Recent wallet activity" subtitle="User wallet ledger snapshot">
          {transactionRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>User</th>
                    <th>Status</th>
                    <th>Amount</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.reference}</td>
                      <td>{row.userName}</td>
                      <td><Badge tone={row.statusValue === 'completed' ? 'green' : 'amber'}>{row.statusLabel}</Badge></td>
                      <td>{row.amountLabel}</td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No wallet transactions found yet.</p>
          )}
        </Panel>

        <Panel title="Wallet controls" subtitle="Typical admin operations">
          <SnapshotItems
            items={[
              { label: 'Inspect balance', value: 'Check available funds' },
              { label: 'Trace source', value: 'Match the request reference' },
              { label: 'Resolve refunds', value: 'Confirm reversal status' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedTransaction)} title="Wallet transaction details" onClose={() => setSelectedId(null)}>
        {selectedTransaction ? (
          <div className="modal-grid">
            <div><span>Reference</span><strong>{selectedTransaction.reference}</strong></div>
            <div><span>User</span><strong>{selectedTransaction.userName}</strong></div>
            <div><span>Status</span><strong>{selectedTransaction.statusLabel}</strong></div>
            <div><span>Amount</span><strong>{selectedTransaction.amountLabel}</strong></div>
            <div><span>Created</span><strong>{selectedTransaction.createdAt}</strong></div>
            <div><span>Completed</span><strong>{selectedTransaction.completedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export const TaskOffersPage = createFeaturePage({
  eyebrow: 'Task Management',
  title: 'Task Offers',
  description: 'Review incoming offers, assignment proposals, and provider acceptance activity.',
  highlights: [
    { label: 'Open offers', value: '27' },
    { label: 'Accepted today', value: '14' },
    { label: 'Declined today', value: '5' },
  ],
  primaryPanel: {
    title: 'Offer workflow',
    subtitle: 'Queue for provider negotiation',
    items: [
      { label: 'New offer', value: 'Needs provider response' },
      { label: 'Reminder cadence', value: 'Notify after 15 minutes' },
      { label: 'Escalation', value: 'Move to open task if expired' },
    ],
  },
  secondaryPanel: {
    title: 'Offer signals',
    subtitle: 'Quick indicators for admins',
    items: [
      { label: 'Acceptance rate', value: '71%' },
      { label: 'Average response', value: '8 min' },
      { label: 'Priority offers', value: 'High-value jobs first' },
    ],
  },
})

export const TaskMediaPage = function TaskMediaPage() {
  const { state } = useAdmin()

  const taskLookup = useMemo(() => {
    const lookup = new Map()
    state.requests.forEach((task) => {
      lookup.set(task.id, task)
    })
    return lookup
  }, [state.requests])

  const mediaRows = useMemo(() => state.taskMedia.map((media) => {
    const task = taskLookup.get(media.task_id)
    const typeValue = String(media.media_type || 'image').toLowerCase()
    return {
      id: media.id,
      taskTitle: task?.title || task?.service || 'Untitled task',
      taskId: media.task_id,
      typeValue,
      typeLabel: typeValue === 'video' ? 'Video' : 'Image',
      url: media.url,
      sizeLabel: formatBytes(media.file_size_bytes),
      createdAt: formatDateTime(media.created_at),
    }
  }), [state.taskMedia, taskLookup])

  const stats = useMemo(() => {
    const images = mediaRows.filter((row) => row.typeValue === 'image').length
    const videos = mediaRows.filter((row) => row.typeValue === 'video').length
    const largeFiles = mediaRows.filter((row) => row.sizeLabel && row.sizeLabel.includes('MB')).length
    return {
      total: mediaRows.length,
      images,
      videos,
      largeFiles,
    }
  }, [mediaRows])

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Task Management"
        title="Task Media"
        description="Handle images, attachments, and evidence files attached to service tasks."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Media records</p></article>
        <article className="info-card"><strong>{stats.images}</strong><p>Images</p></article>
        <article className="info-card"><strong>{stats.videos}</strong><p>Videos</p></article>
        <article className="info-card"><strong>{stats.largeFiles}</strong><p>Large files</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Media library" subtitle="Files linked to tasks and claims">
          {mediaRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Type</th>
                    <th>File size</th>
                    <th>Created</th>
                    <th>URL</th>
                  </tr>
                </thead>
                <tbody>
                  {mediaRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.taskTitle}</strong>
                        <div>{row.taskId}</div>
                      </td>
                      <td><Badge tone={row.typeValue === 'video' ? 'amber' : 'blue'}>{row.typeLabel}</Badge></td>
                      <td>{row.sizeLabel}</td>
                      <td>{row.createdAt}</td>
                      <td>{row.url}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No task media found yet.</p>
          )}
        </Panel>

        <Panel title="Approval checklist" subtitle="Keep moderation consistent">
          <SnapshotItems
            items={[
              { label: 'Image quality', value: 'Readable and complete' },
              { label: 'Metadata', value: 'Timestamp and task id present' },
              { label: 'Retention', value: 'Archive after the case closes' },
            ]}
          />
        </Panel>
      </section>
    </div>
  )
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—'
  const size = Number(bytes)
  if (Number.isNaN(size)) return String(bytes)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function formatDateTime(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}

function toTitleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

function isToday(value) {
  if (!value) return false
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return false
  const today = new Date()
  return parsed.toDateString() === today.toDateString()
}

function isWithinDays(date, days) {
  const now = new Date()
  const diff = date.getTime() - now.getTime()
  return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000
}

function parseDate(value) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed
}

function formatCurrency(amount, currency) {
  if (amount === null || amount === undefined || amount === '') return '—'
  if (typeof amount === 'string' && isNaN(Number(amount))) return amount
  const numeric = Number(amount)
  if (Number.isNaN(numeric)) return String(amount)
  const label = currency || 'PKR'
  return `${label} ${numeric.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

function numericAmount(value) {
  if (typeof value === 'number') return value
  if (!value) return 0
  const normalized = String(value).replace(/[^0-9.-]+/g, '')
  const parsed = Number(normalized)
  return Number.isNaN(parsed) ? 0 : parsed
}

export function ConversationsPage() {
  const { state } = useAdmin()
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const taskLookup = useMemo(() => {
    const lookup = new Map()
    state.requests.forEach((task) => {
      lookup.set(task.id, task)
    })
    return lookup
  }, [state.requests])

  const conversationRows = useMemo(() => state.conversations.map((row) => {
    const client = profileLookup.get(row.client_id)
    const tasker = profileLookup.get(row.tasker_id)
    const task = taskLookup.get(row.task_id)
    const unreadCount = Number(row.client_unread_count || 0) + Number(row.tasker_unread_count || 0)
    return {
      id: row.id,
      taskTitle: task?.title || task?.service || 'Untitled task',
      taskId: row.task_id,
      clientName: client?.full_name || 'Unknown client',
      taskerName: tasker?.full_name || 'Unknown tasker',
      unreadCount,
      preview: row.last_message_preview || 'No messages yet.',
      lastMessageAt: formatDateTime(row.last_message_at),
      isArchived: Boolean(row.client_archived || row.tasker_archived),
      raw: row,
    }
  }), [state.conversations, profileLookup, taskLookup])

  const filteredRows = useMemo(() => {
    if (filter === 'unread') {
      return conversationRows.filter((row) => row.unreadCount > 0)
    }
    if (filter === 'active') {
      return conversationRows.filter((row) => !row.isArchived)
    }
    return conversationRows
  }, [conversationRows, filter])

  const stats = useMemo(() => {
    const active = conversationRows.filter((row) => !row.isArchived).length
    const unread = conversationRows.filter((row) => row.unreadCount > 0).length
    const archived = conversationRows.filter((row) => row.isArchived).length
    return { active, unread, archived }
  }, [conversationRows])

  const selectedConversation = conversationRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Communication"
        title="Conversations"
        description="Monitor live threads between customers and taskers with the latest unread counts."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.active}</strong><p>Active threads</p></article>
        <article className="info-card"><strong>{stats.unread}</strong><p>Unread messages</p></article>
        <article className="info-card"><strong>{stats.archived}</strong><p>Archived threads</p></article>
      </section>

      <section className="two-column-grid">
        <Panel
          title="Inbox overview"
          subtitle="Conversation threads that need attention"
          action={
            <div className="panel-actions">
              <button className={filter === 'all' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('all')}>All</button>
              <button className={filter === 'active' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('active')}>Active</button>
              <button className={filter === 'unread' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('unread')}>Unread</button>
            </div>
          }
        >
          {filteredRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Client</th>
                    <th>Tasker</th>
                    <th>Unread</th>
                    <th>Last message</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>
                        <strong>{row.taskTitle}</strong>
                        <div>{row.taskId}</div>
                      </td>
                      <td>{row.clientName}</td>
                      <td>{row.taskerName}</td>
                      <td><Badge tone={row.unreadCount > 0 ? 'amber' : 'green'}>{row.unreadCount}</Badge></td>
                      <td>{row.lastMessageAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No conversations match this filter yet.</p>
          )}
        </Panel>

        <Panel title="Thread details" subtitle="Click any conversation to review details">
          {selectedConversation ? (
            <div className="snapshot-list">
              <div className="snapshot-item"><span>Task</span><strong>{selectedConversation.taskTitle}</strong></div>
              <div className="snapshot-item"><span>Client</span><strong>{selectedConversation.clientName}</strong></div>
              <div className="snapshot-item"><span>Tasker</span><strong>{selectedConversation.taskerName}</strong></div>
              <div className="snapshot-item"><span>Unread</span><strong>{selectedConversation.unreadCount}</strong></div>
              <div className="snapshot-item"><span>Last message</span><strong>{selectedConversation.preview}</strong></div>
            </div>
          ) : (
            <p>Select a conversation to view its details.</p>
          )}
        </Panel>
      </section>

      <Modal open={Boolean(selectedConversation)} title="Conversation details" onClose={() => setSelectedId(null)}>
        {selectedConversation ? (
          <div className="modal-grid">
            <div><span>Task</span><strong>{selectedConversation.taskTitle}</strong></div>
            <div><span>Task ID</span><strong>{selectedConversation.taskId}</strong></div>
            <div><span>Client</span><strong>{selectedConversation.clientName}</strong></div>
            <div><span>Tasker</span><strong>{selectedConversation.taskerName}</strong></div>
            <div><span>Unread</span><strong>{selectedConversation.unreadCount}</strong></div>
            <div><span>Last update</span><strong>{selectedConversation.lastMessageAt}</strong></div>
            <div><span>Preview</span><strong>{selectedConversation.preview}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function MessagesPage() {
  const { state } = useAdmin()
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const conversationLookup = useMemo(() => {
    const lookup = new Map()
    state.conversations.forEach((conversation) => {
      lookup.set(conversation.id, conversation)
    })
    return lookup
  }, [state.conversations])

  const messageRows = useMemo(() => state.messages.filter((msg) => !msg.is_deleted).map((msg) => {
    const sender = profileLookup.get(msg.sender_id)
    const conversation = conversationLookup.get(msg.conversation_id)
    return {
      id: msg.id,
      senderName: sender?.full_name || 'Unknown sender',
      content: msg.content || 'No message content.',
      messageType: msg.message_type || 'text',
      mediaUrl: msg.media_url,
      isRead: Boolean(msg.is_read),
      createdAt: formatDateTime(msg.created_at),
      conversationId: msg.conversation_id,
      taskId: conversation?.task_id,
    }
  }), [state.messages, profileLookup, conversationLookup])

  const filteredRows = useMemo(() => {
    if (filter === 'unread') {
      return messageRows.filter((row) => !row.isRead)
    }
    if (filter === 'media') {
      return messageRows.filter((row) => row.mediaUrl)
    }
    return messageRows
  }, [messageRows, filter])

  const stats = useMemo(() => {
    const unread = messageRows.filter((row) => !row.isRead).length
    const media = messageRows.filter((row) => row.mediaUrl).length
    return { total: messageRows.length, unread, media }
  }, [messageRows])

  const selectedMessage = messageRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Communication"
        title="Messages"
        description="Review direct messages and see unread counts in real time."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Total messages</p></article>
        <article className="info-card"><strong>{stats.unread}</strong><p>Unread</p></article>
        <article className="info-card"><strong>{stats.media}</strong><p>With media</p></article>
      </section>

      <section className="two-column-grid">
        <Panel
          title="Message queue"
          subtitle="Incoming and outgoing service messages"
          action={
            <div className="panel-actions">
              <button className={filter === 'all' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('all')}>All</button>
              <button className={filter === 'unread' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('unread')}>Unread</button>
              <button className={filter === 'media' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('media')}>With media</button>
            </div>
          }
        >
          {filteredRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Sender</th>
                    <th>Message</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.senderName}</td>
                      <td>{row.content}</td>
                      <td>{toTitleCase(row.messageType)}</td>
                      <td><Badge tone={row.isRead ? 'green' : 'amber'}>{row.isRead ? 'Read' : 'Unread'}</Badge></td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No messages found for this filter.</p>
          )}
        </Panel>

        <Panel title="Message details" subtitle="Select a message to review the full content">
          {selectedMessage ? (
            <div className="snapshot-list">
              <div className="snapshot-item"><span>Sender</span><strong>{selectedMessage.senderName}</strong></div>
              <div className="snapshot-item"><span>Status</span><strong>{selectedMessage.isRead ? 'Read' : 'Unread'}</strong></div>
              <div className="snapshot-item"><span>Type</span><strong>{toTitleCase(selectedMessage.messageType)}</strong></div>
              <div className="snapshot-item"><span>Conversation</span><strong>{selectedMessage.conversationId}</strong></div>
              <div className="snapshot-item"><span>Message</span><strong>{selectedMessage.content}</strong></div>
            </div>
          ) : (
            <p>Select a message to view its details.</p>
          )}
        </Panel>
      </section>

      <Modal open={Boolean(selectedMessage)} title="Message details" onClose={() => setSelectedId(null)}>
        {selectedMessage ? (
          <div className="modal-grid">
            <div><span>Sender</span><strong>{selectedMessage.senderName}</strong></div>
            <div><span>Status</span><strong>{selectedMessage.isRead ? 'Read' : 'Unread'}</strong></div>
            <div><span>Type</span><strong>{toTitleCase(selectedMessage.messageType)}</strong></div>
            <div><span>Conversation</span><strong>{selectedMessage.conversationId}</strong></div>
            <div><span>Task</span><strong>{selectedMessage.taskId || '—'}</strong></div>
            <div><span>Created</span><strong>{selectedMessage.createdAt}</strong></div>
            <div><span>Message</span><strong>{selectedMessage.content}</strong></div>
            <div><span>Media</span><strong>{selectedMessage.mediaUrl || '—'}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function SupportTicketsPage() {
  const { state } = useAdmin()
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const ticketRows = useMemo(() => state.supportTickets.map((ticket) => {
    const user = profileLookup.get(ticket.user_id)
    const statusValue = String(ticket.status || 'open').toLowerCase()
    const priorityValue = String(ticket.priority || 'medium').toLowerCase()
    return {
      id: ticket.id,
      subject: ticket.subject,
      userName: user?.full_name || 'Unknown user',
      statusValue,
      statusLabel: toTitleCase(statusValue),
      priorityValue,
      priorityLabel: toTitleCase(priorityValue),
      createdAt: formatDateTime(ticket.created_at),
      resolvedAt: ticket.resolved_at ? formatDateTime(ticket.resolved_at) : '—',
      raw: ticket,
    }
  }), [state.supportTickets, profileLookup])

  const filteredRows = useMemo(() => {
    if (filter === 'open') {
      return ticketRows.filter((row) => row.statusValue === 'open')
    }
    if (filter === 'resolved') {
      return ticketRows.filter((row) => row.statusValue === 'resolved')
    }
    if (filter === 'high') {
      return ticketRows.filter((row) => row.priorityValue === 'high')
    }
    return ticketRows
  }, [ticketRows, filter])

  const stats = useMemo(() => {
    const open = ticketRows.filter((row) => row.statusValue === 'open').length
    const high = ticketRows.filter((row) => row.priorityValue === 'high').length
    const resolvedToday = ticketRows.filter((row) => row.resolvedAt !== '—' && isToday(row.raw.resolved_at)).length
    return { open, high, resolvedToday }
  }, [ticketRows])

  const selectedTicket = ticketRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Communication"
        title="Support Tickets"
        description="Track issue reports, priorities, and resolution progress across the support desk."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.open}</strong><p>Open tickets</p></article>
        <article className="info-card"><strong>{stats.high}</strong><p>High priority</p></article>
        <article className="info-card"><strong>{stats.resolvedToday}</strong><p>Resolved today</p></article>
      </section>

      <section className="two-column-grid">
        <Panel
          title="Ticket queue"
          subtitle="Cases waiting for support action"
          action={
            <div className="panel-actions">
              <button className={filter === 'all' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('all')}>All</button>
              <button className={filter === 'open' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('open')}>Open</button>
              <button className={filter === 'resolved' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('resolved')}>Resolved</button>
              <button className={filter === 'high' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('high')}>High priority</button>
            </div>
          }
        >
          {filteredRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>User</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.subject}</td>
                      <td>{row.userName}</td>
                      <td><Badge tone={row.statusValue === 'resolved' ? 'green' : 'amber'}>{row.statusLabel}</Badge></td>
                      <td><Badge tone={row.priorityValue === 'high' ? 'rose' : row.priorityValue === 'low' ? 'blue' : 'amber'}>{row.priorityLabel}</Badge></td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No support tickets found.</p>
          )}
        </Panel>

        <Panel title="Ticket details" subtitle="Select a ticket to review its details">
          {selectedTicket ? (
            <div className="snapshot-list">
              <div className="snapshot-item"><span>Subject</span><strong>{selectedTicket.subject}</strong></div>
              <div className="snapshot-item"><span>User</span><strong>{selectedTicket.userName}</strong></div>
              <div className="snapshot-item"><span>Status</span><strong>{selectedTicket.statusLabel}</strong></div>
              <div className="snapshot-item"><span>Priority</span><strong>{selectedTicket.priorityLabel}</strong></div>
              <div className="snapshot-item"><span>Created</span><strong>{selectedTicket.createdAt}</strong></div>
              <div className="snapshot-item"><span>Resolved</span><strong>{selectedTicket.resolvedAt}</strong></div>
            </div>
          ) : (
            <p>Select a ticket to review details.</p>
          )}
        </Panel>
      </section>

      <Modal open={Boolean(selectedTicket)} title="Support ticket details" onClose={() => setSelectedId(null)}>
        {selectedTicket ? (
          <div className="modal-grid">
            <div><span>Subject</span><strong>{selectedTicket.subject}</strong></div>
            <div><span>User</span><strong>{selectedTicket.userName}</strong></div>
            <div><span>Status</span><strong>{selectedTicket.statusLabel}</strong></div>
            <div><span>Priority</span><strong>{selectedTicket.priorityLabel}</strong></div>
            <div><span>Created</span><strong>{selectedTicket.createdAt}</strong></div>
            <div><span>Resolved</span><strong>{selectedTicket.resolvedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function SupportMessagesPage() {
  const { state } = useAdmin()
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const messageRows = useMemo(() => state.supportMessages.map((message) => {
    const sender = profileLookup.get(message.sender_id)
    return {
      id: message.id,
      ticketId: message.ticket_id,
      senderName: sender?.full_name || (message.is_agent ? 'Support agent' : 'Unknown sender'),
      content: message.content,
      isAgent: Boolean(message.is_agent),
      mediaUrl: message.media_url,
      createdAt: formatDateTime(message.created_at),
    }
  }), [state.supportMessages, profileLookup])

  const filteredRows = useMemo(() => {
    if (filter === 'agent') {
      return messageRows.filter((row) => row.isAgent)
    }
    if (filter === 'attachments') {
      return messageRows.filter((row) => row.mediaUrl)
    }
    return messageRows
  }, [messageRows, filter])

  const stats = useMemo(() => {
    const agentNotes = messageRows.filter((row) => row.isAgent).length
    const attachments = messageRows.filter((row) => row.mediaUrl).length
    return { total: messageRows.length, agentNotes, attachments }
  }, [messageRows])

  const selectedMessage = messageRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Communication"
        title="Support Messages"
        description="Manage internal notes and message threads attached to support cases."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Message entries</p></article>
        <article className="info-card"><strong>{stats.agentNotes}</strong><p>Agent notes</p></article>
        <article className="info-card"><strong>{stats.attachments}</strong><p>Attachments</p></article>
      </section>

      <section className="two-column-grid">
        <Panel
          title="Case conversations"
          subtitle="Internal thread archive"
          action={
            <div className="panel-actions">
              <button className={filter === 'all' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('all')}>All</button>
              <button className={filter === 'agent' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('agent')}>Agent notes</button>
              <button className={filter === 'attachments' ? 'text-button active' : 'text-button'} type="button" onClick={() => setFilter('attachments')}>Attachments</button>
            </div>
          }
        >
          {filteredRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Sender</th>
                    <th>Message</th>
                    <th>Type</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.ticketId}</td>
                      <td>{row.senderName}</td>
                      <td>{row.content}</td>
                      <td><Badge tone={row.isAgent ? 'blue' : 'green'}>{row.isAgent ? 'Agent' : 'User'}</Badge></td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No support messages available.</p>
          )}
        </Panel>

        <Panel title="Message etiquette" subtitle="Keep support records clean">
          <SnapshotItems
            items={[
              { label: 'Be specific', value: 'Reference the case id' },
              { label: 'Be concise', value: 'Write the next action only' },
              { label: 'Be traceable', value: 'Log every admin change' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedMessage)} title="Support message details" onClose={() => setSelectedId(null)}>
        {selectedMessage ? (
          <div className="modal-grid">
            <div><span>Ticket</span><strong>{selectedMessage.ticketId}</strong></div>
            <div><span>Sender</span><strong>{selectedMessage.senderName}</strong></div>
            <div><span>Type</span><strong>{selectedMessage.isAgent ? 'Agent' : 'User'}</strong></div>
            <div><span>Created</span><strong>{selectedMessage.createdAt}</strong></div>
            <div><span>Message</span><strong>{selectedMessage.content}</strong></div>
            <div><span>Media</span><strong>{selectedMessage.mediaUrl || '—'}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function PaymentMethodsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const methodRows = useMemo(() => state.paymentMethods.map((method) => {
    const owner = profileLookup.get(method.user_id)
    const typeValue = String(method.type || 'card').toLowerCase()
    const verified = Boolean(method.is_verified)
    return {
      id: method.id,
      userName: owner?.full_name || 'Unknown user',
      typeValue,
      typeLabel: toTitleCase(typeValue),
      displayName: method.display_name || method.card_brand || method.bank_name || 'Payment method',
      maskedNumber: method.masked_number || method.account_number_hash || '—',
      isDefault: Boolean(method.is_default),
      verified,
      createdAt: formatDateTime(method.created_at),
      updatedAt: formatDateTime(method.updated_at),
      raw: method,
    }
  }), [state.paymentMethods, profileLookup])

  const stats = useMemo(() => {
    const verified = methodRows.filter((row) => row.verified).length
    const unverified = methodRows.length - verified
    const defaults = methodRows.filter((row) => row.isDefault).length
    return { total: methodRows.length, verified, unverified, defaults }
  }, [methodRows])

  const selectedMethod = methodRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Financial"
        title="Payment Methods"
        description="Configure cards, transfers, cashout routes, and gateway settings used by the platform."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Total methods</p></article>
        <article className="info-card"><strong>{stats.verified}</strong><p>Verified</p></article>
        <article className="info-card"><strong>{stats.unverified}</strong><p>Unverified</p></article>
        <article className="info-card"><strong>{stats.defaults}</strong><p>Default methods</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Configured methods" subtitle="What the platform accepts">
          {methodRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Type</th>
                    <th>Label</th>
                    <th>Masked</th>
                    <th>Status</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody>
                  {methodRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.userName}</td>
                      <td>{row.typeLabel}</td>
                      <td>{row.displayName}</td>
                      <td>{row.maskedNumber}</td>
                      <td><Badge tone={row.verified ? 'green' : 'amber'}>{row.verified ? 'Verified' : 'Unverified'}</Badge></td>
                      <td>{row.isDefault ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No payment methods found yet.</p>
          )}
        </Panel>

        <Panel title="Risk controls" subtitle="Payment safeguards to verify">
          <SnapshotItems
            items={[
              { label: 'Daily limits', value: 'Check thresholds' },
              { label: 'KYC rules', value: 'Match provider status' },
              { label: 'Fallback route', value: 'Keep one backup gateway' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedMethod)} title="Payment method details" onClose={() => setSelectedId(null)}>
        {selectedMethod ? (
          <div className="modal-grid">
            <div><span>User</span><strong>{selectedMethod.userName}</strong></div>
            <div><span>Type</span><strong>{selectedMethod.typeLabel}</strong></div>
            <div><span>Label</span><strong>{selectedMethod.displayName}</strong></div>
            <div><span>Masked</span><strong>{selectedMethod.maskedNumber}</strong></div>
            <div><span>Status</span><strong>{selectedMethod.verified ? 'Verified' : 'Unverified'}</strong></div>
            <div><span>Default</span><strong>{selectedMethod.isDefault ? 'Yes' : 'No'}</strong></div>
            <div><span>Created</span><strong>{selectedMethod.createdAt}</strong></div>
            <div><span>Updated</span><strong>{selectedMethod.updatedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function TransactionsPage() {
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

  const transactionRows = useMemo(() => state.walletTransactions.map((txn) => {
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
      raw: txn,
    }
  }), [state.walletTransactions, walletLookup, profileLookup, methodLookup])

  const stats = useMemo(() => {
    const successful = transactionRows.filter((row) => row.statusValue === 'completed' || row.statusValue === 'success').length
    const pending = transactionRows.filter((row) => row.statusValue === 'pending').length
    const refunded = transactionRows.filter((row) => row.statusValue === 'refunded').length
    return { total: transactionRows.length, successful, pending, refunded }
  }, [transactionRows])

  const selectedTransaction = transactionRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Financial"
        title="Transactions"
        description="Track revenue, refunds, and wallet activity with the same transaction ledger used for reconciliation."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Ledger rows</p></article>
        <article className="info-card"><strong>{stats.successful}</strong><p>Successful</p></article>
        <article className="info-card"><strong>{stats.pending}</strong><p>Pending</p></article>
        <article className="info-card"><strong>{stats.refunded}</strong><p>Refunded</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Transaction ledger" subtitle="Latest payment records">
          {transactionRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>User</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Amount</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.reference}</td>
                      <td>{row.userName}</td>
                      <td>{row.methodLabel}</td>
                      <td><Badge tone={row.statusValue === 'completed' ? 'green' : row.statusValue === 'pending' ? 'amber' : row.statusValue === 'refunded' ? 'rose' : 'blue'}>{row.statusLabel}</Badge></td>
                      <td>{row.amountLabel}</td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No wallet transactions found yet.</p>
          )}
        </Panel>

        <Panel title="Checks" subtitle="Quick reconciliation steps">
          <SnapshotItems
            items={[
              { label: 'Match request', value: 'Verify the request reference' },
              { label: 'Confirm gateway', value: 'Check provider response' },
              { label: 'Close the loop', value: 'Mark refunded or completed' },
            ]}
          />
        </Panel>
      </section>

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

export function PromotionsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const promotionRows = useMemo(() => state.promotions.map((promo) => {
    const expiresAt = promo.expires_at ? new Date(promo.expires_at) : null
    return {
      id: promo.id,
      title: promo.title,
      subtitle: promo.subtitle || '—',
      tag: promo.tag || '—',
      category: promo.category || 'All',
      promoType: toTitleCase(promo.promo_type || 'trending'),
      discount: promo.discount_percentage ?? 0,
      isActive: Boolean(promo.is_active),
      startsAt: promo.starts_at ? formatDateTime(promo.starts_at) : '—',
      expiresAt: promo.expires_at ? formatDateTime(promo.expires_at) : '—',
      isExpiringSoon: expiresAt ? isWithinDays(expiresAt, 7) : false,
    }
  }), [state.promotions])

  const stats = useMemo(() => {
    const active = promotionRows.filter((row) => row.isActive).length
    const expiringSoon = promotionRows.filter((row) => row.isExpiringSoon).length
    const upcoming = promotionRows.filter((row) => row.startsAt !== '—' && !row.isActive).length
    return { active, expiringSoon, upcoming }
  }, [promotionRows])

  const selectedPromotion = promotionRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Financial"
        title="Promotions"
        description="Manage coupons, platform boosts, and campaign rules for user acquisition."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.active}</strong><p>Active campaigns</p></article>
        <article className="info-card"><strong>{stats.expiringSoon}</strong><p>Expiring soon</p></article>
        <article className="info-card"><strong>{stats.upcoming}</strong><p>Scheduled</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Campaigns" subtitle="Current promotional controls">
          {promotionRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Discount</th>
                    <th>Status</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {promotionRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.title}</td>
                      <td>{row.promoType}</td>
                      <td>{row.discount}%</td>
                      <td><Badge tone={row.isActive ? 'green' : 'amber'}>{row.isActive ? 'Active' : 'Scheduled'}</Badge></td>
                      <td>{row.expiresAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No promotions found yet.</p>
          )}
        </Panel>

        <Panel title="Promotion rules" subtitle="Things to verify before launch">
          <SnapshotItems
            items={[
              { label: 'Target audience', value: 'User or provider segment' },
              { label: 'Expiry date', value: 'Avoid stale offers' },
              { label: 'Budget cap', value: 'Protect margin' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedPromotion)} title="Promotion details" onClose={() => setSelectedId(null)}>
        {selectedPromotion ? (
          <div className="modal-grid">
            <div><span>Title</span><strong>{selectedPromotion.title}</strong></div>
            <div><span>Subtitle</span><strong>{selectedPromotion.subtitle}</strong></div>
            <div><span>Tag</span><strong>{selectedPromotion.tag}</strong></div>
            <div><span>Category</span><strong>{selectedPromotion.category}</strong></div>
            <div><span>Type</span><strong>{selectedPromotion.promoType}</strong></div>
            <div><span>Discount</span><strong>{selectedPromotion.discount}%</strong></div>
            <div><span>Status</span><strong>{selectedPromotion.isActive ? 'Active' : 'Scheduled'}</strong></div>
            <div><span>Starts</span><strong>{selectedPromotion.startsAt}</strong></div>
            <div><span>Expires</span><strong>{selectedPromotion.expiresAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function ReferralsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const referralRows = useMemo(() => state.referrals.map((ref) => {
    const referrer = profileLookup.get(ref.referrer_id)
    const referee = profileLookup.get(ref.referee_id)
    const statusValue = String(ref.status || 'pending').toLowerCase()
    return {
      id: ref.id,
      referrerName: referrer?.full_name || 'Unknown referrer',
      refereeName: referee?.full_name || 'Unknown referee',
      code: ref.code,
      statusValue,
      statusLabel: toTitleCase(statusValue),
      rewardAmount: formatCurrency(ref.reward_amount, 'PKR'),
      completedAt: ref.completed_at ? formatDateTime(ref.completed_at) : '—',
      createdAt: formatDateTime(ref.created_at),
    }
  }), [state.referrals, profileLookup])

  const stats = useMemo(() => {
    const pending = referralRows.filter((row) => row.statusValue === 'pending').length
    const completed = referralRows.filter((row) => row.statusValue === 'completed').length
    const totalRewards = referralRows.reduce((sum, row) => sum + numericAmount(row.rewardAmount), 0)
    return { pending, completed, totalRewards }
  }, [referralRows])

  const selectedReferral = referralRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Financial"
        title="Referrals"
        description="Monitor invites, earned credits, and the top-performing referral sources."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.pending}</strong><p>Pending referrals</p></article>
        <article className="info-card"><strong>{stats.completed}</strong><p>Completed referrals</p></article>
        <article className="info-card"><strong>{formatCurrency(stats.totalRewards, 'PKR')}</strong><p>Total rewards</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Referral performance" subtitle="Who is bringing new users">
          {referralRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Referrer</th>
                    <th>Referee</th>
                    <th>Code</th>
                    <th>Status</th>
                    <th>Reward</th>
                  </tr>
                </thead>
                <tbody>
                  {referralRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.referrerName}</td>
                      <td>{row.refereeName}</td>
                      <td>{row.code}</td>
                      <td><Badge tone={row.statusValue === 'completed' ? 'green' : 'amber'}>{row.statusLabel}</Badge></td>
                      <td>{row.rewardAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No referrals found yet.</p>
          )}
        </Panel>

        <Panel title="Reward rules" subtitle="Typical referral incentives">
          <SnapshotItems
            items={[
              { label: 'New sign-up credit', value: 'Wallet bonus' },
              { label: 'Completed task bonus', value: 'Unlock after first order' },
              { label: 'Fraud check', value: 'Block duplicate accounts' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedReferral)} title="Referral details" onClose={() => setSelectedId(null)}>
        {selectedReferral ? (
          <div className="modal-grid">
            <div><span>Referrer</span><strong>{selectedReferral.referrerName}</strong></div>
            <div><span>Referee</span><strong>{selectedReferral.refereeName}</strong></div>
            <div><span>Code</span><strong>{selectedReferral.code}</strong></div>
            <div><span>Status</span><strong>{selectedReferral.statusLabel}</strong></div>
            <div><span>Reward</span><strong>{selectedReferral.rewardAmount}</strong></div>
            <div><span>Created</span><strong>{selectedReferral.createdAt}</strong></div>
            <div><span>Completed</span><strong>{selectedReferral.completedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function BookmarksPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const taskLookup = useMemo(() => {
    const lookup = new Map()
    state.requests.forEach((task) => {
      lookup.set(task.id, task)
    })
    return lookup
  }, [state.requests])

  const bookmarkRows = useMemo(() => state.bookmarks.map((bookmark) => {
    const user = profileLookup.get(bookmark.user_id)
    const task = taskLookup.get(bookmark.task_id)
    return {
      id: bookmark.id,
      userName: user?.full_name || 'Unknown user',
      taskTitle: task?.title || task?.service || 'Task',
      taskId: bookmark.task_id,
      createdAt: formatDateTime(bookmark.created_at),
    }
  }), [state.bookmarks, profileLookup, taskLookup])

  const stats = useMemo(() => {
    const users = new Set(bookmarkRows.map((row) => row.userName))
    const tasks = new Set(bookmarkRows.map((row) => row.taskId))
    return { total: bookmarkRows.length, users: users.size, tasks: tasks.size }
  }, [bookmarkRows])

  const selectedBookmark = bookmarkRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Saved Data"
        title="Bookmarks"
        description="Manage saved tasks and user bookmarks across the platform."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Saved items</p></article>
        <article className="info-card"><strong>{stats.users}</strong><p>Users</p></article>
        <article className="info-card"><strong>{stats.tasks}</strong><p>Tasks bookmarked</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Saved records" subtitle="Bookmarks tied to tasks">
          {bookmarkRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Task</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {bookmarkRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.userName}</td>
                      <td>{row.taskTitle}</td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No bookmarks found yet.</p>
          )}
        </Panel>

        <Panel title="Cleanup actions" subtitle="Housekeeping rules">
          <SnapshotItems
            items={[
              { label: 'Merge duplicates', value: 'Keep one canonical entry' },
              { label: 'Remove stale', value: 'Archive deleted records' },
              { label: 'Protect privacy', value: 'Limit visibility by role' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedBookmark)} title="Bookmark details" onClose={() => setSelectedId(null)}>
        {selectedBookmark ? (
          <div className="modal-grid">
            <div><span>User</span><strong>{selectedBookmark.userName}</strong></div>
            <div><span>Task</span><strong>{selectedBookmark.taskTitle}</strong></div>
            <div><span>Task ID</span><strong>{selectedBookmark.taskId}</strong></div>
            <div><span>Created</span><strong>{selectedBookmark.createdAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function SavedLocationsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const locationRows = useMemo(() => state.savedLocations.map((location) => {
    const user = profileLookup.get(location.user_id)
    const label = location.custom_label || location.label || 'Saved location'
    return {
      id: location.id,
      userName: user?.full_name || 'Unknown user',
      label,
      address: location.address,
      city: location.city || '—',
      isDefault: Boolean(location.is_default),
      createdAt: formatDateTime(location.created_at),
      updatedAt: formatDateTime(location.updated_at),
    }
  }), [state.savedLocations, profileLookup])

  const stats = useMemo(() => {
    const defaults = locationRows.filter((row) => row.isDefault).length
    const cities = new Set(locationRows.map((row) => row.city)).size
    return { total: locationRows.length, defaults, cities }
  }, [locationRows])

  const selectedLocation = locationRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Saved Data"
        title="Saved Locations"
        description="Review stored addresses and frequently used service locations."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Saved locations</p></article>
        <article className="info-card"><strong>{stats.defaults}</strong><p>Default addresses</p></article>
        <article className="info-card"><strong>{stats.cities}</strong><p>Cities covered</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Location library" subtitle="Recent address records">
          {locationRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Label</th>
                    <th>Address</th>
                    <th>City</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody>
                  {locationRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.userName}</td>
                      <td>{row.label}</td>
                      <td>{row.address}</td>
                      <td>{row.city}</td>
                      <td>{row.isDefault ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No saved locations found yet.</p>
          )}
        </Panel>

        <Panel title="Location hygiene" subtitle="What to keep in sync">
          <SnapshotItems
            items={[
              { label: 'Geocoding', value: 'Validate coordinates' },
              { label: 'Duplicates', value: 'Consolidate repeated entries' },
              { label: 'Privacy', value: 'Hide exact address where needed' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedLocation)} title="Location details" onClose={() => setSelectedId(null)}>
        {selectedLocation ? (
          <div className="modal-grid">
            <div><span>User</span><strong>{selectedLocation.userName}</strong></div>
            <div><span>Label</span><strong>{selectedLocation.label}</strong></div>
            <div><span>Address</span><strong>{selectedLocation.address}</strong></div>
            <div><span>City</span><strong>{selectedLocation.city}</strong></div>
            <div><span>Default</span><strong>{selectedLocation.isDefault ? 'Yes' : 'No'}</strong></div>
            <div><span>Created</span><strong>{selectedLocation.createdAt}</strong></div>
            <div><span>Updated</span><strong>{selectedLocation.updatedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export function SocialAccountsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((profile) => {
      lookup.set(profile.id, profile)
    })
    return lookup
  }, [state.users])

  const accountRows = useMemo(() => state.socialAccounts.map((account) => {
    const user = profileLookup.get(account.user_id)
    return {
      id: account.id,
      userName: user?.full_name || 'Unknown user',
      provider: toTitleCase(account.provider || 'provider'),
      email: account.provider_email || '—',
      connected: Boolean(account.is_connected),
      connectedAt: formatDateTime(account.connected_at),
      createdAt: formatDateTime(account.created_at),
      updatedAt: formatDateTime(account.updated_at),
    }
  }), [state.socialAccounts, profileLookup])

  const stats = useMemo(() => {
    const connected = accountRows.filter((row) => row.connected).length
    const disconnected = accountRows.filter((row) => !row.connected).length
    const providers = new Set(accountRows.map((row) => row.provider)).size
    return { connected, disconnected, providers }
  }, [accountRows])

  const selectedAccount = accountRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Platform"
        title="Social Accounts"
        description="Track linked social logins, sync health, and account connection status."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.connected}</strong><p>Connected</p></article>
        <article className="info-card"><strong>{stats.disconnected}</strong><p>Disconnected</p></article>
        <article className="info-card"><strong>{stats.providers}</strong><p>Providers</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Connected providers" subtitle="Social auth and linked identity records">
          {accountRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Provider</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Connected</th>
                  </tr>
                </thead>
                <tbody>
                  {accountRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.userName}</td>
                      <td>{row.provider}</td>
                      <td>{row.email}</td>
                      <td><Badge tone={row.connected ? 'green' : 'rose'}>{row.connected ? 'Connected' : 'Disconnected'}</Badge></td>
                      <td>{row.connectedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No social accounts found yet.</p>
          )}
        </Panel>

        <Panel title="Policy" subtitle="How connections are managed">
          <SnapshotItems
            items={[
              { label: 'Disconnect', value: 'Allow user-initiated unlinking' },
              { label: 'Audit log', value: 'Keep provider connection history' },
              { label: 'Recovery', value: 'Require email fallback' },
            ]}
          />
        </Panel>
      </section>

      <Modal open={Boolean(selectedAccount)} title="Social account details" onClose={() => setSelectedId(null)}>
        {selectedAccount ? (
          <div className="modal-grid">
            <div><span>User</span><strong>{selectedAccount.userName}</strong></div>
            <div><span>Provider</span><strong>{selectedAccount.provider}</strong></div>
            <div><span>Email</span><strong>{selectedAccount.email}</strong></div>
            <div><span>Status</span><strong>{selectedAccount.connected ? 'Connected' : 'Disconnected'}</strong></div>
            <div><span>Connected</span><strong>{selectedAccount.connectedAt}</strong></div>
            <div><span>Created</span><strong>{selectedAccount.createdAt}</strong></div>
            <div><span>Updated</span><strong>{selectedAccount.updatedAt}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

export const UserAnalyticsPage = function UserAnalyticsPage() {
  const { state } = useAdmin()
  const userGrowth = buildMonthlySeries(state.users, (row) => (row.created_at ? 1 : 0), 6)

  const accountHealth = [
    { label: 'Active', value: state.users.filter((user) => user.is_online).length, color: '#2447d8' },
    { label: 'Verified', value: state.users.filter((user) => user.is_verified || String(user.v_status || '').toLowerCase() === 'verified').length, color: '#16a34a' },
    { label: 'Suspended', value: state.users.filter((user) => String(user.v_status || '').toLowerCase() === 'suspended').length, color: '#ef4444' },
  ]

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Analytics"
        title="User Analytics"
        description="Follow account growth, verification states, and engagement trends across the user base."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{state.users.length}</strong><p>Registered users</p></article>
        <article className="info-card"><strong>{accountHealth[1].value}</strong><p>Verified users</p></article>
        <article className="info-card"><strong>{accountHealth[2].value}</strong><p>Suspended users</p></article>
      </section>

      <section className="two-column-grid">
        <LineChartCard title="User growth" subtitle="Monthly account additions" points={userGrowth} accent="#1f44d3" />
        <DonutChartCard title="Account health" subtitle="Current user status distribution" items={accountHealth} />
      </section>

      <Panel title="Operational notes" subtitle="What this page should answer for the admin team">
        <SnapshotItems
          items={[
            { label: 'High-value users', value: 'Prioritize support and issue resolution' },
            { label: 'Suspended accounts', value: 'Review before reactivation' },
            { label: 'Verification pipeline', value: 'Watch pending reviews for bottlenecks' },
          ]}
        />
      </Panel>
    </div>
  )
}

export const TaskReportsPage = function TaskReportsPage() {
  const { state } = useAdmin()
  const statusMap = buildStatusBreakdown(state.requests)
  const taskSummary = [
    { label: 'Open', value: statusMap.open },
    { label: 'In Progress', value: statusMap.inProgress },
    { label: 'Completed', value: statusMap.completed },
    { label: 'Cancelled', value: statusMap.cancelled },
  ]

  const requestTrend = buildMonthlySeries(state.requests, () => 1, 8)
  const requestStatusBreakdown = [
    { label: 'Open', value: statusMap.open, color: '#f59e0b' },
    { label: 'In Progress', value: statusMap.inProgress, color: '#2447d8' },
    { label: 'Completed', value: statusMap.completed, color: '#16a34a' },
    { label: 'Cancelled', value: statusMap.cancelled, color: '#ef4444' },
  ]

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Analytics"
        title="Task Reports"
        description="Combine task volume, lifecycle status, and completion breakdowns for operations reporting."
      />

      <section className="two-column-grid">
        <BarChartCard title="Task trend" subtitle="Requests created by month" points={requestTrend} accent="#f97316" />
        <DonutChartCard title="Task status" subtitle="Current operational distribution" items={requestStatusBreakdown} />
      </section>

      <Panel title="Report summary" subtitle="Fast facts for operations meetings">
        <SnapshotItems items={taskSummary.map((item) => ({ label: item.label, value: item.value }))} />
      </Panel>
    </div>
  )
}

function buildMonthlySeries(rows, valueAccessor, monthsCount) {
  const count = monthsCount || 6
  const months = []
  const now = new Date()
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short' }),
      value: 0,
    })
  }

  const buckets = new Map(months.map((month) => [month.key, month]))
  rows.forEach((row) => {
    const raw = row.created_at || row.createdAt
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

function buildStatusBreakdown(tasks) {
  return tasks.reduce((acc, task) => {
    const status = String(task.status || '').toLowerCase()
    if (status === 'completed') acc.completed += 1
    else if (status === 'cancelled') acc.cancelled += 1
    else if (status === 'in_progress' || status === 'active') acc.inProgress += 1
    else acc.open += 1
    return acc
  }, { open: 0, inProgress: 0, completed: 0, cancelled: 0 })
}