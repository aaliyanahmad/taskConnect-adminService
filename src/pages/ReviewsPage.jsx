import React, { useMemo, useState } from 'react'
import { Badge, Modal, Panel, SectionHeader } from '../components/PageCommon'
import { useAdmin } from '../hooks/useAdmin'

export function ReviewsPage() {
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

  const reviewRows = useMemo(() => state.reviews.map((review) => {
    const reviewer = profileLookup.get(review.reviewer_id)
    const reviewee = profileLookup.get(review.reviewee_id)
    const task = taskLookup.get(review.task_id)
    return {
      id: review.id,
      reviewerName: reviewer?.full_name || 'Unknown reviewer',
      revieweeName: reviewee?.full_name || 'Unknown provider',
      reviewerRole: review.reviewer_role || 'client',
      rating: review.rating || 0,
      comment: review.comment || 'No comment provided.',
      statusLabel: review.is_flagged ? 'Flagged' : review.is_public ? 'Visible' : 'Hidden',
      statusTone: review.is_flagged ? 'rose' : review.is_public ? 'green' : 'amber',
      taskTitle: task?.title || task?.service || 'Task',
      createdAt: formatDateTime(review.created_at),
    }
  }), [state.reviews, profileLookup, taskLookup])

  const stats = useMemo(() => {
    const flagged = reviewRows.filter((row) => row.statusLabel === 'Flagged').length
    const visible = reviewRows.filter((row) => row.statusLabel === 'Visible').length
    const hidden = reviewRows.filter((row) => row.statusLabel === 'Hidden').length
    return { total: reviewRows.length, flagged, visible, hidden }
  }, [reviewRows])

  const selectedReview = reviewRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Reviews & Ratings"
        title="Moderate customer feedback and quality issues"
        description="Hide inappropriate reviews, keep public feedback clean, and track user reputation."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Total reviews</p></article>
        <article className="info-card"><strong>{stats.visible}</strong><p>Visible</p></article>
        <article className="info-card"><strong>{stats.hidden}</strong><p>Hidden</p></article>
        <article className="info-card"><strong>{stats.flagged}</strong><p>Flagged</p></article>
      </section>

      <Panel title="Review moderation" subtitle="Latest feedback records from completed requests">
        <div className="review-list">
          {reviewRows.map((review) => (
            <article key={review.id} className="review-card" onClick={() => setSelectedId(review.id)}>
              <div className="review-top">
                <strong>{review.reviewerName}</strong>
                <Badge tone={review.statusTone}>{review.statusLabel}</Badge>
              </div>
              <div className="review-provider">{review.revieweeName}</div>
              <div className="review-rating">{renderStars(review.rating)}</div>
              <p>{review.comment}</p>
            </article>
          ))}
        </div>
      </Panel>

      <Modal open={Boolean(selectedReview)} title="Review details" onClose={() => setSelectedId(null)}>
        {selectedReview ? (
          <div className="modal-grid">
            <div><span>Reviewer</span><strong>{selectedReview.reviewerName}</strong></div>
            <div><span>Role</span><strong>{toTitleCase(selectedReview.reviewerRole)}</strong></div>
            <div><span>Provider</span><strong>{selectedReview.revieweeName}</strong></div>
            <div><span>Task</span><strong>{selectedReview.taskTitle}</strong></div>
            <div><span>Status</span><strong>{selectedReview.statusLabel}</strong></div>
            <div><span>Rating</span><strong>{selectedReview.rating}</strong></div>
            <div><span>Created</span><strong>{selectedReview.createdAt}</strong></div>
            <div><span>Comment</span><strong>{selectedReview.comment}</strong></div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function renderStars(value) {
  const rating = Math.max(0, Math.min(5, Number(value) || 0))
  return '★'.repeat(rating) + '☆'.repeat(5 - rating)
}

function toTitleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

function formatDateTime(value) {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}