import React from 'react'
export { Modal } from './Modal'

export function SectionHeader({ eyebrow, title, description, action }) {
  return (
    <div className="section-header">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, change, tone }) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        <span className="stat-change">{change}</span>
      </div>
      <div className="stat-value">{value}</div>
    </article>
  )
}

export function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <article className={`panel ${className}`}>
      {(title || subtitle || action) && (
        <div className="panel-header">
          <div>
            {title ? <h3>{title}</h3> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {action}
        </div>
      )}
      {children}
    </article>
  )
}

export function Badge({ children, tone = 'default' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) {
    return null
  }

  return (
    <div className="pagination-row">
      <button className="ghost-button" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button className="ghost-button" type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state panel">
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function Toolbar({ children, className = '' }) {
  return (
    <div className={`toolbar-row ${className}`}>
      {children}
    </div>
  )
}

export function DataTable({ columns, rows, rowKey, renderCell }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]}>
              {columns.map((column) => (
                <td key={column.key} data-label={column.label}>
                  {renderCell ? renderCell(column.key, row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}