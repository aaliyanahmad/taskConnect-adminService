import React from 'react'

const iconPaths = {
  dashboard: 'M4 13h7V4H4zm0 7h7v-5H4zm9 0h7V11h-7zm0-16v7h7V4z',
  users: 'M16 11a4 4 0 10-4-4 4 4 0 004 4zm-7 9a7 7 0 0114 0zM5 11a3 3 0 100-6 3 3 0 000 6zm0 2c-2.8 0-5 1.8-5 4v2h10v-2c0-2.2-2.2-4-5-4z',
  provider: 'M3 6h18v12H3zm2 2v8h14V8zM7 10h4v4H7z',
  category: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 4h7v3h-7z',
  request: 'M5 4h14v16H5zm2 4h10v2H7zm0 4h10v2H7zm0 4h6v2H7z',
  payment: 'M4 7h16v10H4zm0 2v-2h16v2zm3 5h4v2H7z',
  review: 'M12 2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 16.8 6.2 19.8l1.1-6.4L2.6 8.8l6.5-.9z',
  notification: 'M12 22a2.2 2.2 0 002-2h-4a2.2 2.2 0 002 2zm6-6V11a6 6 0 10-12 0v5L4 18v1h16v-1z',
  report: 'M5 3h14v18H5zm3 5h8v2H8zm0 4h8v2H8zm0 4h5v2H8z',
  search: 'M10 4a6 6 0 104.6 10l4.7 4.7 1.4-1.4-4.7-4.7A6 6 0 0010 4z',
  bell: 'M12 22a2 2 0 002-2h-4a2 2 0 002 2zm6-6V11a6 6 0 00-12 0v5l-2 2v1h16v-1z',
  menu: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z',
  logout: 'M10 17l1.4-1.4-2.6-2.6H20V11H8.8l2.6-2.6L10 7l-5 5zm-6 4h8v-2H4z',
  calendar: 'M7 2h2v2h6V2h2v2h3v18H4V4h3zm-1 6h12V6H6z',
  trend: 'M4 16l5-5 4 4 7-8 2 2-9 10-4-4-4 4z',
  shield: 'M12 2l8 4v6c0 5.5-3.7 9.8-8 10-4.3-.2-8-4.5-8-10V6z',
  plus: 'M11 4h2v16h-2zM4 11h16v2H4z',
  filter: 'M4 5h16l-6 7v5l-4 2v-7z',
  edit: 'M4 17.2V20h2.8l8.2-8.2-2.8-2.8zM18.4 6.2a1 1 0 000-1.4l-1.2-1.2a1 1 0 00-1.4 0l-1.8 1.8 2.6 2.6z',
  trash: 'M7 6V4h10v2h5v2H2V6zm2 4h2v8H9zm4 0h2v8h-2zM7 10h10l-1 10H8z',
  upload: 'M5 18h14v2H5zm7-14l5 5h-3v6h-4V9H7z',
  camera: 'M9 4l1.5 2h3L15 4h4v16H5V4zM12 9a3 3 0 100 6 3 3 0 000-6z',
  check: 'M9.2 16.2l-4-4 1.4-1.4 2.6 2.6 8-8 1.4 1.4z',
  close: 'M6 6l12 12M18 6L6 18',
  collapse: 'M9 6l-5 6 5 6v-4h11v-4H9z',
  expand: 'M15 6l5 6-5 6v-4H4v-4h11z',
}

export function Icon({ name, className = 'w-5 h-5', style }) {
  const path = iconPaths[name] ?? iconPaths.dashboard
  const mergedStyle = name === 'search'
    ? { width: '100px', height: '300px', color: '#94a3b8', ...style }
    : style

  return (
    <svg className={className} style={mergedStyle} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  )
}