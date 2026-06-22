import React, { useMemo, useState } from 'react'
import { Badge, Modal, Panel, SectionHeader } from '../components/PageCommon'
import { Icon } from '../components/Icon'
import { useAdmin } from '../hooks/useAdmin'
import { isValidCnic, mapStatusTone } from '../services/adminApi'

export function CNICVerificationsPage() {
  const { state, actions } = useAdmin()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedId, setSelectedId] = useState(state.cnicVerifications[0]?.id ?? '')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewImage, setPreviewImage] = useState('')
  const [biometricLoading, setBiometricLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', cnic: '', role: 'User', frontPreview: '', backPreview: '', selfiePreview: '' })

  const filteredRecords = useMemo(() => state.cnicVerifications.filter((record) => {
    const matchesQuery = [record.name, record.cnic, record.role].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesStatus = statusFilter === 'All' || record.status === statusFilter
    return matchesQuery && matchesStatus
  }), [query, statusFilter, state.cnicVerifications])

  const selectedRecord = filteredRecords.find((record) => record.id === selectedId) ?? filteredRecords[0] ?? state.cnicVerifications[0]

  async function handleFileInput(event, key) {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => setForm((current) => ({ ...current, [key]: String(reader.result) }))
    reader.readAsDataURL(file)
  }

  async function submitRecord(event) {
    event.preventDefault()
    setError('')

    if (!isValidCnic(form.cnic)) {
      setError('CNIC must match #####-#######-#')
      return
    }

    const record = await actions.submitCnic(form)
    setSelectedId(record.id)
    setForm({ name: '', cnic: '', role: 'User', frontPreview: '', backPreview: '', selfiePreview: '' })
  }

  async function runBiometricCheck() {
    if (!selectedRecord) return
    setBiometricLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 700))
    const digits = Number(selectedRecord.cnic.replace(/\D/g, '').slice(-1))
    await actions.reviewCnic(selectedRecord.id, digits % 2 === 0 ? 'Approved' : 'Rejected', 'Biometric simulation completed.')
    setBiometricLoading(false)
  }

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Identity Verification"
        title="CNIC verification workflow"
        description="Submit CNIC documents, simulate biometric checks, and approve or reject identities with a persistent review log."
        action={<button className="primary-button" type="button"><Icon name="upload" /> New verification</button>}
      />

      <section className="two-column-grid">
        <Panel title="Verification intake" subtitle="Capture CNIC front, back, and selfie documents">
          <form className="form-card" onSubmit={submitRecord}>
            <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label>CNIC<input value={form.cnic} onChange={(event) => setForm({ ...form, cnic: event.target.value })} placeholder="35201-1234567-1" /></label>
            <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option>User</option><option>Admin</option></select></label>
            <label>CNIC front<input type="file" accept="image/*" onChange={(event) => handleFileInput(event, 'frontPreview')} /></label>
            <label>CNIC back<input type="file" accept="image/*" onChange={(event) => handleFileInput(event, 'backPreview')} /></label>
            <label>Selfie<input type="file" accept="image/*" onChange={(event) => handleFileInput(event, 'selfiePreview')} /></label>
            {error ? <div className="form-error">{error}</div> : null}
            <div className="form-actions">
              <button className="ghost-button" type="button" onClick={() => setForm({ name: '', cnic: '', role: 'User', frontPreview: '', backPreview: '', selfiePreview: '' })}>Reset</button>
              <button className="primary-button" type="submit"><Icon name="check" /> Submit verification</button>
            </div>
          </form>
        </Panel>

        <Panel title="Review queue" subtitle="Pending, approved, and rejected verification records">
          <div className="toolbar-row">
            <label className="toolbar-field select-field">
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                {['All', 'Pending', 'Approved', 'Rejected'].map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>

          <div className="notification-list compact">
            {filteredRecords.map((record) => (
              <button key={record.id} className={`notification-card notification-card-button ${selectedId === record.id ? 'is-selected' : ''}`} type="button" onClick={() => setSelectedId(record.id)}>
                <strong>{record.name}</strong>
                <p>{record.cnic}</p>
                <div className="notification-meta">
                  <span>{record.role}</span>
                  <span>{record.updatedAt}</span>
                  <Badge tone={mapStatusTone(record.status)}>{record.status}</Badge>
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </section>

      <section className="two-column-grid">
        <Panel title="Detailed review" subtitle="Approve, reject, and simulate biometric verification">
          {selectedRecord ? (
            <div className="request-detail">
              <div className="detail-top">
                <div>
                  <strong>{selectedRecord.name}</strong>
                  <p>{selectedRecord.cnic} · {selectedRecord.role}</p>
                </div>
                <Badge tone={mapStatusTone(selectedRecord.status)}>{selectedRecord.status}</Badge>
              </div>

              <div className="snapshot-list">
                <div className="snapshot-item"><span>Biometric</span><strong>{selectedRecord.biometricStatus}</strong></div>
                <div className="snapshot-item"><span>Submitted</span><strong>{selectedRecord.submittedAt}</strong></div>
                <div className="snapshot-item"><span>Updated</span><strong>{selectedRecord.updatedAt}</strong></div>
              </div>

              <div className="form-actions">
                <button className="ghost-button" type="button" onClick={() => actions.reviewCnic(selectedRecord.id, 'Approved', 'Manually approved by admin.')}>Approve</button>
                <button className="ghost-button" type="button" onClick={() => actions.reviewCnic(selectedRecord.id, 'Rejected', 'Manually rejected by admin.')}>Reject</button>
                <button className="primary-button" type="button" onClick={runBiometricCheck} disabled={biometricLoading}>{biometricLoading ? 'Checking...' : 'Run biometric check'}</button>
              </div>

              <div className="timeline-list">
                {selectedRecord.logs.map((log) => (
                  <div key={`${selectedRecord.id}-${log.time}-${log.note}`} className="timeline-item">
                    <span>{log.time}</span>
                    <p>{log.note}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Panel>

        <Panel title="Document preview" subtitle="Open stored uploads in a quick preview modal">
          <div className="category-grid">
            {['frontPreview', 'backPreview', 'selfiePreview'].map((key) => (
              <button key={key} className="preview-card" type="button" onClick={() => { setPreviewImage(selectedRecord?.[key] || ''); setPreviewOpen(true) }}>
                <strong>{key.replace('Preview', '')}</strong>
                <p>{selectedRecord?.[key] ? 'Preview document' : 'No upload yet'}</p>
              </button>
            ))}
          </div>
        </Panel>
      </section>

      <Modal open={previewOpen} title="Document preview" onClose={() => setPreviewOpen(false)}>
        {previewImage ? <img src={previewImage} alt="CNIC preview" className="preview-image" /> : <p>No image available.</p>}
      </Modal>
    </div>
  )
}