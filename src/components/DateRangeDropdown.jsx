import React, { useRef, useState, useEffect } from 'react'

export function DateRangeDropdown() {
  const [open, setOpen] = useState(false)
  const [fromDate, setFromDate] = useState('2026-04-17')
  const [toDate, setToDate] = useState('2026-05-17')
  const ref = useRef(null)

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [])

  function apply() {
    setOpen(false)
  }

  function clear() {
    setFromDate('')
    setToDate('')
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 bg-white text-sm shadow-sm hover:shadow focus:outline-none"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3M3 11h18M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        <span className="text-slate-700">{fromDate || 'From'} - {toDate || 'To'}</span>
      </button>

      {open ? (
        <div className="absolute right-0 mt-2 w-80 z-50 bg-white rounded-lg shadow-soft border border-slate-200">
          <div className="px-4 py-3 rounded-t-lg" style={{ background: '#1a80b8' }}>
            <div className="flex items-start justify-between text-white">
              <div>
                <div className="font-semibold">✦ Select Date Range</div>
                <div className="text-sm opacity-90">31 days selected</div>
              </div>
              <button onClick={() => setOpen(false)} className="ml-3 text-white opacity-90 hover:opacity-100">✕</button>
            </div>
          </div>

          <div className="px-4 py-3">
            <label className="block text-xs text-slate-600">From Date</label>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              <input className="flex-1 px-3 py-2 border rounded-md text-sm" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>

            <label className="block text-xs text-slate-600 mt-3">To Date</label>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full" style={{ background: '#1a80b8' }} />
              <input className="flex-1 px-3 py-2 border rounded-md text-sm" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setFromDate(''); setToDate(''); }} className="px-3 py-2 border rounded text-sm">Last 30 Days</button>
              <button type="button" onClick={() => { /* current month mock */ setFromDate('2026-05-01'); setToDate('2026-05-31'); }} className="px-3 py-2 rounded text-sm bg-emerald-100 text-emerald-800">Current Month</button>
              <button type="button" onClick={() => { const d = new Date().toISOString().slice(0, 10); setFromDate(d); setToDate(d); }} className="px-3 py-2 border rounded text-sm">Today</button>
              <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate() - 1); const s = d.toISOString().slice(0, 10); setFromDate(s); setToDate(s); }} className="px-3 py-2 border rounded text-sm">Yesterday</button>
            </div>
          </div>

          <div className="px-4 py-3 border-t flex gap-2">
            <button type="button" onClick={clear} className="flex-1 px-3 py-2 rounded-md border text-sm">Clear</button>
            <button type="button" onClick={apply} className="flex-1 px-3 py-2 rounded-md text-white text-sm" style={{ background: '#1a80b8' }}>Apply Filter</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default DateRangeDropdown
