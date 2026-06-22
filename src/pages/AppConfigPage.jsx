import React, { useMemo, useState } from 'react'
import { Modal, Panel, SectionHeader } from '../components/PageCommon'
import { useAdmin } from '../hooks/useAdmin'

export function AppConfigPage() {
  const { state } = useAdmin()
  const [selectedId, setSelectedId] = useState(null)

  const configRows = useMemo(() => state.appConfig.map((config) => ({
    id: String(config.id ?? ''),
    latestVersion: config.latest_version,
    minSupportedVersion: config.min_supported_version || '—',
    updateUrl: config.update_url,
    forceUpdate: Boolean(config.force_update),
    maintenanceMode: Boolean(config.maintenance_mode),
    createdAt: formatDateTime(config.created_at),
  })), [state.appConfig])

  const stats = useMemo(() => {
    const forceUpdates = configRows.filter((row) => row.forceUpdate).length
    const maintenance = configRows.filter((row) => row.maintenanceMode).length
    return { total: configRows.length, forceUpdates, maintenance }
  }, [configRows])

  const selectedConfig = configRows.find((row) => row.id === selectedId) ?? null

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="System Settings"
        title="App Config"
        description="Manage application-level configuration, feature toggles, and environment settings."
      />

      <section className="info-grid">
        <article className="info-card"><strong>{stats.total}</strong><p>Config rows</p></article>
        <article className="info-card"><strong>{stats.forceUpdates}</strong><p>Force update</p></article>
        <article className="info-card"><strong>{stats.maintenance}</strong><p>Maintenance mode</p></article>
      </section>

      <section className="two-column-grid">
        <Panel title="Application configuration" subtitle="Latest version settings and update rules">
          {configRows.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Latest</th>
                    <th>Minimum</th>
                    <th>Force update</th>
                    <th>Maintenance</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {configRows.map((row) => (
                    <tr key={row.id} onClick={() => setSelectedId(row.id)}>
                      <td>{row.latestVersion}</td>
                      <td>{row.minSupportedVersion}</td>
                      <td>{row.forceUpdate ? 'On' : 'Off'}</td>
                      <td>{row.maintenanceMode ? 'On' : 'Off'}</td>
                      <td>{row.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No app configuration rows found yet.</p>
          )}
        </Panel>

        <Panel title="Update guidance" subtitle="Recommended checks before publishing">
          <div className="snapshot-list">
            <div className="snapshot-item"><span>Version hygiene</span><strong>Keep semantic versioning consistent</strong></div>
            <div className="snapshot-item"><span>Force update</span><strong>Use only for critical fixes</strong></div>
            <div className="snapshot-item"><span>Maintenance</span><strong>Enable during planned downtime</strong></div>
          </div>
        </Panel>
      </section>

      <Modal open={Boolean(selectedConfig)} title="App config details" onClose={() => setSelectedId(null)}>
        {selectedConfig ? (
          <div className="modal-grid">
            <div><span>Latest version</span><strong>{selectedConfig.latestVersion}</strong></div>
            <div><span>Minimum version</span><strong>{selectedConfig.minSupportedVersion}</strong></div>
            <div><span>Update URL</span><strong>{selectedConfig.updateUrl}</strong></div>
            <div><span>Force update</span><strong>{selectedConfig.forceUpdate ? 'On' : 'Off'}</strong></div>
            <div><span>Maintenance mode</span><strong>{selectedConfig.maintenanceMode ? 'On' : 'Off'}</strong></div>
            <div><span>Created</span><strong>{selectedConfig.createdAt}</strong></div>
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
