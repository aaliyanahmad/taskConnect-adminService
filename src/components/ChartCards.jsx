import React from 'react'

function maxValue(points) {
  return Math.max(...points.map((point) => point.value), 1)
}

export function LineChartCard({ title, subtitle, points, accent = '#2447d8' }) {
  const width = 640
  const height = 240
  const topPadding = 24
  const graphHeight = height - 48
  const graphWidth = width - 48
  const max = maxValue(points)
  const step = graphWidth / Math.max(points.length - 1, 1)

  const values = points.map((point, index) => {
    const x = 24 + index * step
    const y = topPadding + graphHeight - (point.value / max) * graphHeight
    return `${x},${y}`
  })

  return (
    <article className="panel chart-panel">
      <div className="panel-header">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label={title}>
        {[0, 1, 2, 3].map((tick) => (
          <line key={tick} x1="24" x2={width - 24} y1={topPadding + (graphHeight / 3) * tick} y2={topPadding + (graphHeight / 3) * tick} className="chart-grid" />
        ))}
        <polyline fill="none" stroke={accent} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" points={values.join(' ')} />
        {points.map((point, index) => {
          const x = 24 + index * step
          const y = topPadding + graphHeight - (point.value / max) * graphHeight
          return <circle key={point.label} cx={x} cy={y} r="5" fill={accent} />
        })}
      </svg>

      <div className="chart-legend">
        {points.map((point) => (
          <span key={point.label}>
            <strong>{point.label}</strong> {point.value}
          </span>
        ))}
      </div>
    </article>
  )
}

export function BarChartCard({ title, subtitle, points, accent = '#f59e0b' }) {
  const max = maxValue(points)

  return (
    <article className="panel chart-panel">
      <div className="panel-header">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="bar-chart">
        {points.map((point) => (
          <div key={point.label} className="bar-row">
            <div className="bar-label">{point.label}</div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(point.value / max) * 100}%`, background: accent }} />
            </div>
            <div className="bar-value">{point.value}</div>
          </div>
        ))}
      </div>
    </article>
  )
}

export function DonutChartCard({ title, subtitle, items }) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  const radius = 74
  const strokeWidth = 20
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <article className="panel chart-panel">
      <div className="panel-header">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="donut-wrap">
        <svg viewBox="0 0 220 220" className="donut-chart" role="img" aria-label={title}>
          <circle cx="110" cy="110" r={radius} stroke="rgba(148,163,184,0.22)" strokeWidth={strokeWidth} fill="none" />
          {items.map((item) => {
            const dash = (item.value / total) * circumference
            const segment = (
              <circle
                key={item.label}
                cx="110"
                cy="110"
                r={radius}
                stroke={item.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 110 110)"
              />
            )
            offset += dash
            return segment
          })}
        </svg>

        <div className="donut-center">
          <strong>{total}</strong>
          <span>requests</span>
        </div>
      </div>

      <div className="legend-list">
        {items.map((item) => (
          <div key={item.label} className="legend-item">
            <span className="legend-swatch" style={{ background: item.color }} />
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>
    </article>
  )
}