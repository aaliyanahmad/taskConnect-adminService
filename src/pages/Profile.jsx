import React from 'react'

export default function Profile() {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="relative bg-gradient-to-r from-sky-200 to-sky-100 rounded-lg overflow-hidden">
        <div className="p-6">
          <h2 className="text-2xl font-semibold">Our Vision</h2>
          <p className="mt-2 text-sm text-slate-700">Deliver an intuitive admin experience focused on clarity and action.</p>
        </div>
        <div className="absolute left-6 -bottom-12 flex items-center">
          <div className="relative">
            <img src="https://i.pravatar.cc/96" alt="avatar" className="h-24 w-24 rounded-full border-4 border-white shadow" />
            <span className="absolute right-0 bottom-0 bg-white rounded-full p-1 shadow">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 11l6 6L21 11l-6-6-6 6z" /></svg>
            </span>
          </div>
          <div className="ml-4">
            <div className="text-lg font-bold">Shamsia <span className="font-normal">(shamsia)</span></div>
            <div className="mt-1 inline-flex items-center text-sm text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full">● ACTIVE</div>
          </div>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 border rounded">
            <div className="text-xs text-slate-500">Designation</div>
            <div className="mt-2 font-medium">💼 Operations Admin</div>
          </div>
          <div className="p-4 border rounded">
            <div className="text-xs text-slate-500">Role</div>
            <div className="mt-2 font-medium">🔑 ADMIN, SUPERADMIN</div>
          </div>
          <div className="p-4 border rounded">
            <div className="text-xs text-slate-500">Email</div>
            <div className="mt-2 font-medium">✉️ shamsia@localadmin.com</div>
          </div>
        </div>

        <div className="p-4 border rounded">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Activity Logs (10)</div>
          </div>

          <div className="mt-4 flex items-start justify-between">
            <div>
              <div className="text-sm">Updated a request</div>
              <div className="mt-2 text-xs inline-flex items-center gap-2 text-slate-500">
                <span className="px-2 py-1 text-xs bg-slate-100 text-slate-700 rounded">REQUEST UPDATE</span>
              </div>
            </div>
            <div className="text-xs text-slate-400">May 14, 2026 12:49 AM</div>
          </div>
        </div>
      </div>
    </div>
  )
}
