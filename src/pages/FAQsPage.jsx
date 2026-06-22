import React, { useMemo, useState } from 'react'
import { Modal, Panel, SectionHeader } from '../components/PageCommon'
import { useAdmin } from '../hooks/useAdmin'

export function FAQsPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const faqRows = useMemo(() => state.faqs.map((faq) => ({
    id: faq.id,
    question: faq.question,
    answer: faq.answer,
    category: faq.category || 'General',
    sortOrder: faq.sort_order ?? 0,
    isActive: Boolean(faq.is_active),
    createdAt: formatDateTime(faq.created_at),
  })), [state.faqs])

  const stats = useMemo(() => {
    const active = faqRows.filter((row) => row.isActive).length
    const categories = new Set(faqRows.map((row) => row.category)).size
    return { total: faqRows.length, active, categories }
  }, [faqRows])

  const selectedFaq = faqRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="System Settings"
        title="FAQs"
        description="Manage the frequently asked questions content shown to customers and users."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Total FAQs</p></article>
        <article className="info-card"><strong>{stats.active}</strong><p>Active</p></article>
        <article className="info-card"><strong>{stats.categories}</strong><p>Categories</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="FAQ library" subtitle="Published and draft help center entries">
          {faqRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Question</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Order</th>
                  </tr>
                </thead>
                <tbody>
                  {faqRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.question}</td>
                      <td>{row.category}</td>
                      <td>{row.isActive ? 'Active' : 'Inactive'}</td>
                      <td>{row.sortOrder}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No FAQ entries found yet.</p>
          )}
        </Panel>

        <Panel title="Help center guidance" subtitle="Suggestions for maintaining quality">
          <div className="snapshot-list">
            <div className="snapshot-item"><span>Clarity</span><strong>Keep answers short and actionable</strong></div>
            <div className="snapshot-item"><span>Search</span><strong>Use consistent keywords</strong></div>
            <div className="snapshot-item"><span>Ordering</span><strong>Prioritize top support topics</strong></div>
          </div>
        </Panel>
      </section>

      <Modal open={Boolean(selectedFaq)} title="FAQ details" onClose={() => setSelectedId(null)}>
        {selectedFaq ? (
          <div className="modal-grid">
            <div><span>Question</span><strong>{selectedFaq.question}</strong></div>
            <div><span>Category</span><strong>{selectedFaq.category}</strong></div>
            <div><span>Status</span><strong>{selectedFaq.isActive ? 'Active' : 'Inactive'}</strong></div>
            <div><span>Order</span><strong>{selectedFaq.sortOrder}</strong></div>
            <div><span>Created</span><strong>{selectedFaq.createdAt}</strong></div>
            <div><span>Answer</span><strong>{selectedFaq.answer}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function formatDateTime(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}
