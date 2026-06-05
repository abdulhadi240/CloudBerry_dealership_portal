'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AppStatusBadge } from '@/components/StatusBadge'
import type { Application, ApplicationDocument, DocumentType, ApplicationStatus } from '@/lib/types'

const DOC_LABELS: Record<DocumentType, string> = {
  photo_id_front:   'Photo ID (Front)',
  photo_id_back:    'Photo ID (Back)',
  proof_of_income:  'Proof of Income',
  bank_statement:   'Bank Statement',
  insurance_quote:  'Insurance Quote',
  other:            'Other',
}

const REQUIRED_DOCS: DocumentType[] = ['photo_id_front', 'photo_id_back', 'proof_of_income', 'bank_statement']

type Tab = 'all' | ApplicationStatus

const TABS: { key: Tab; label: string; color: string }[] = [
  { key: 'all',                 label: 'All',          color: '' },
  { key: 'pending',             label: 'Pending',      color: '' },
  { key: 'under_review',        label: 'Under Review', color: '' },
  { key: 'approved',            label: 'Approved',     color: '' },
  { key: 'rejected',            label: 'Rejected',     color: '' },
]

function ProgressBar({ docs }: { docs: ApplicationDocument[] }) {
  const done = REQUIRED_DOCS.filter(t => docs.some(d => d.document_type === t && d.status !== 'rejected'))
  const pct = Math.round((done.length / REQUIRED_DOCS.length) * 100)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500 font-medium">Document progress</span>
        <span className="font-bold text-blue-600">{pct}%</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full cb-gradient rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-1 pt-1">
        {REQUIRED_DOCS.map(type => {
          const doc = docs.find(d => d.document_type === type)
          const uploaded = !!doc && doc.status !== 'rejected'
          return (
            <div key={type} className="flex items-center gap-1.5">
              <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 ${
                doc?.status === 'verified' ? 'bg-emerald-100' : uploaded ? 'bg-blue-100' : 'bg-slate-100'
              }`}>
                {uploaded
                  ? <svg className={`w-2 h-2 ${doc?.status === 'verified' ? 'text-emerald-600' : 'text-blue-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/>
                    </svg>
                  : <div className="w-1 h-1 rounded-full bg-slate-300" />
                }
              </div>
              <span className={`text-xs truncate ${uploaded ? 'text-slate-600' : 'text-slate-400'}`}>{DOC_LABELS[type]}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function AppCard({ app, docs }: { app: Application; docs: ApplicationDocument[] }) {
  const listing = app.vehicle_listings as any
  const v = listing?.vehicles

  return (
    <div className="bg-white rounded-2xl border border-slate-200 hover:border-blue-200 hover:shadow-md transition-all duration-200 overflow-hidden group">
      {/* Status bar at top */}
      <div className={`h-1 w-full ${
        app.status === 'approved' ? 'bg-emerald-400' :
        app.status === 'rejected' ? 'bg-red-400' :
        app.status === 'under_review' ? 'bg-amber-400' :
        app.status === 'documents_submitted' ? 'bg-blue-400' :
        'bg-slate-200'
      }`} />

      <div className="p-5">
        <div className="flex items-start justify-between mb-4 gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 truncate">
              {v ? `${v.year} ${v.make} ${v.model}` : 'Vehicle Application'}
            </h3>
            {listing?.price && (
              <p className="text-slate-400 text-sm mt-0.5">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(listing.price)}
                {listing?.mileage ? ` · ${new Intl.NumberFormat('en-US').format(listing.mileage)} mi` : ''}
              </p>
            )}
          </div>
          <AppStatusBadge status={app.status} />
        </div>

        {/* Show progress only for non-terminal states */}
        {(app.status === 'pending' || app.status === 'documents_submitted') && (
          <div className="mb-4">
            <ProgressBar docs={docs} />
          </div>
        )}

        {/* Approved / rejected message */}
        {app.status === 'approved' && (
          <div className="mb-4 bg-emerald-50 rounded-xl px-3.5 py-2.5 text-xs text-emerald-700 font-medium border border-emerald-100">
            🎉 Approved — a team member will contact you shortly.
          </div>
        )}
        {app.status === 'rejected' && (
          <div className="mb-4 bg-red-50 rounded-xl px-3.5 py-2.5 text-xs text-red-600 font-medium">
            Not approved at this time. Contact the dealership for more info.
          </div>
        )}
        {app.admin_notes && (
          <div className="mb-4 bg-blue-50 rounded-xl px-3.5 py-2.5 text-xs text-blue-700">
            <span className="font-semibold">Note: </span>{app.admin_notes}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">
            {new Date(app.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <Link
            href={`/dashboard/application/${app.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:gap-2 transition-all cursor-pointer"
          >
            View details
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 animate-pulse">
      <div className="flex justify-between">
        <div className="space-y-2">
          <div className="h-4 bg-slate-100 rounded w-40" />
          <div className="h-3 bg-slate-100 rounded w-24" />
        </div>
        <div className="h-6 bg-slate-100 rounded-full w-20" />
      </div>
      <div className="h-2 bg-slate-100 rounded-full" />
      <div className="grid grid-cols-2 gap-1">
        {[1,2,3,4].map(i => <div key={i} className="h-3 bg-slate-100 rounded" />)}
      </div>
    </div>
  )
}

export function ApplicationsList({
  applications,
  allDocs,
  profileComplete,
}: {
  applications: Application[]
  allDocs: ApplicationDocument[]
  profileComplete: boolean
}) {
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

  if (applications.length === 0) {
    if (!profileComplete) return null
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <div className="w-14 h-14 cb-gradient rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-md">
          <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="font-semibold text-slate-800">No applications yet</p>
        <p className="text-slate-400 text-sm mt-1">Click &ldquo;Start Application&rdquo; above to begin.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">My Applications</h2>
        <span className="text-xs text-slate-400">{applications.length} total</span>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {TABS.filter(t => countFor(t.key) > 0 || t.key === 'all').map(tab => {
          const active = activeTab === tab.key
          const count = countFor(tab.key)
          return (
            <button
              key={tab.key}
              onClick={() => handleTab(tab.key)}
              className={`
                flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap
                transition-all duration-200 cursor-pointer flex-shrink-0
                ${active
                  ? 'cb-gradient text-white shadow-md shadow-blue-200'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'
                }
              `}
            >
              {tab.label}
              <span className={`font-bold px-1.5 py-0.5 rounded-full text-[10px] ${
                active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
              }`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-4">
        {tabLoading
          ? [1,2].map(i => <SkeletonCard key={i} />)
          : filtered.length === 0
            ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                No {TABS.find(t => t.key === activeTab)?.label.toLowerCase()} applications.
              </div>
            )
            : filtered.map((app: Application) => (
                <AppCard
                  key={app.id}
                  app={app}
                  docs={(allDocs ?? []).filter((d: ApplicationDocument) => d.application_id === app.id)}
                />
              ))
        }
      </div>
    </div>
  )
}
