'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AppStatusBadge } from '@/components/StatusBadge'
import type { ApplicationStatus } from '@/lib/types'

type Tab = 'all' | ApplicationStatus

const TABS: { key: Tab; label: string }[] = [
  { key: 'all',                 label: 'All' },
  { key: 'pending',             label: 'Pending' },
  { key: 'documents_submitted', label: 'Docs Submitted' },
  { key: 'under_review',        label: 'Under Review' },
  { key: 'approved',            label: 'Approved' },
  { key: 'rejected',            label: 'Rejected' },
]

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {[140, 120, 80, 60, 50].map((w, i) => (
        <td key={i} className="px-6 py-4">
          <div className="h-4 bg-slate-100 rounded-lg" style={{ width: w }} />
        </td>
      ))}
    </tr>
  )
}

export function ApplicationsTable({ applications }: { applications: any[] }) {
  const [activeTab, setActiveTab] = useState<Tab>('all')
  const [tabLoading, setTabLoading] = useState(false)

  function handleTab(tab: Tab) {
    if (tab === activeTab) return
    setTabLoading(true)
    setActiveTab(tab)
    setTimeout(() => setTabLoading(false), 280)
  }

  const filtered = activeTab === 'all'
    ? applications
    : applications.filter(a => a.status === activeTab)

  function countFor(tab: Tab) {
    return tab === 'all' ? applications.length : applications.filter(a => a.status === tab).length
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
        <p className="text-slate-500 text-sm mt-1">
          {applications.length} total application{applications.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {TABS.map(tab => {
          const count = countFor(tab.key)
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => handleTab(tab.key)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap
                transition-all duration-200 cursor-pointer flex-shrink-0
                ${active
                  ? 'cb-gradient text-white shadow-md shadow-blue-200'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'
                }
              `}
            >
              {tab.label}
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
              }`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-6 py-3">Customer</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-6 py-3">Vehicle</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-6 py-3">Status</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-6 py-3">Date</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tabLoading && [1,2,3].map(i => <SkeletonRow key={i} />)}

              {!tabLoading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center">
                        <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <p className="text-sm font-medium text-slate-500">
                        No {activeTab !== 'all' ? TABS.find(t => t.key === activeTab)?.label.toLowerCase() : ''} applications
                      </p>
                    </div>
                  </td>
                </tr>
              )}

              {!tabLoading && filtered.map((app: any) => {
                const c = app.profiles
                const v = app.vehicle_listings?.vehicles
                return (
                  <tr key={app.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 cb-gradient rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {(c?.full_name ?? c?.email ?? '?')[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{c?.full_name ?? '—'}</p>
                          <p className="text-xs text-slate-400">{c?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-800">
                        {v ? `${v.year} ${v.make} ${v.model}` : '—'}
                      </p>
                      {app.vehicle_listings?.price && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(app.vehicle_listings.price)}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <AppStatusBadge status={app.status} />
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {new Date(app.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/customers/${app.customer_id}?app=${app.id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:gap-2 transition-all"
                      >
                        Review
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7"/>
                        </svg>
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
