'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { ApplicationDocument, DocumentStatus, DocumentType } from '@/lib/types'

const DOC_LABELS: Record<DocumentType, string> = {
  photo_id_front:   'Photo ID (Front)',
  photo_id_back:    'Photo ID (Back)',
  proof_of_income:  'Proof of Income',
  bank_statement:   'Bank Statement',
  insurance_quote:  'Insurance Quote',
  other:            'Other Document',
}

function DocRow({ doc }: { doc: ApplicationDocument }) {
  const supabase = createClient()
  const router = useRouter()
  const [status, setStatus] = useState<DocumentStatus>(doc.status)
  const [saving, setSaving] = useState<DocumentStatus | null>(null)

  async function updateDoc(newStatus: DocumentStatus) {
    setSaving(newStatus)
    await supabase.from('application_documents').update({ status: newStatus }).eq('id', doc.id)
    setStatus(newStatus)
    setSaving(null)
    router.refresh()
  }

  const cardStyle: Record<DocumentStatus, string> = {
    pending:  'bg-slate-50 border-slate-200',
    verified: 'bg-emerald-50 border-emerald-200',
    rejected: 'bg-red-50 border-red-200',
  }

  return (
    <div className={`rounded-2xl border-2 p-4 transition-all ${cardStyle[status]}`}>
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
          status === 'verified' ? 'bg-emerald-100' :
          status === 'rejected' ? 'bg-red-100' : 'bg-slate-100'
        }`}>
          {status === 'verified' ? (
            <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
            </svg>
          ) : status === 'rejected' ? (
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/>
            </svg>
          ) : (
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
            </svg>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-slate-900">{DOC_LABELS[doc.document_type]}</p>
            {doc.reupload_count > 0 && (
              <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-200">
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
                Reuploaded ({doc.reupload_count})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 truncate mt-0.5">{doc.file_name}</p>
          {doc.file_size && (
            <p className="text-xs text-slate-400 mt-0.5">
              {doc.file_size < 1024 * 1024
                ? `${(doc.file_size / 1024).toFixed(1)} KB`
                : `${(doc.file_size / (1024 * 1024)).toFixed(1)} MB`}
            </p>
          )}
        </div>

        <a
          href={`/api/admin/doc-url?path=${encodeURIComponent(doc.storage_path)}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-2.5 py-1.5 bg-white rounded-lg border border-blue-200 hover:border-blue-300 transition-colors flex-shrink-0 cursor-pointer"
        >
          View ↗
        </a>
      </div>

      {/* Buttons */}
      <div className="flex gap-2 mt-3 pt-3 border-t border-slate-200/60">
        <button
          onClick={() => updateDoc('rejected')}
          disabled={!!saving || status === 'rejected'}
          className={`relative flex-1 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed
            ${status === 'rejected' ? 'bg-red-500 text-white shadow-sm' : 'bg-white text-red-500 border border-red-200 hover:bg-red-50'}
            disabled:opacity-50`}
        >
          <span className={saving === 'rejected' ? 'opacity-0' : ''}>{status === 'rejected' ? '✕ Rejected' : 'Reject'}</span>
          {saving === 'rejected' && <span className="absolute inset-0 flex items-center justify-center"><svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg></span>}
        </button>

        <button
          onClick={() => updateDoc('verified')}
          disabled={!!saving || status === 'verified'}
          className={`relative flex-1 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed
            ${status === 'verified' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-white text-emerald-600 border border-emerald-200 hover:bg-emerald-50'}
            disabled:opacity-50`}
        >
          <span className={saving === 'verified' ? 'opacity-0' : ''}>{status === 'verified' ? '✓ Approved' : 'Approve'}</span>
          {saving === 'verified' && <span className="absolute inset-0 flex items-center justify-center"><svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg></span>}
        </button>
      </div>
    </div>
  )
}

export function DocReview({ docs }: { docs: ApplicationDocument[] }) {
  if (docs.length === 0) return <p className="text-slate-400 text-sm py-2">No documents uploaded yet.</p>

  const verified = docs.filter(d => d.status === 'verified').length
  const rejected = docs.filter(d => d.status === 'rejected').length
  const pending  = docs.filter(d => d.status === 'pending').length

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-xs font-semibold">
        <span className="text-slate-400">{docs.length} document{docs.length !== 1 ? 's' : ''}</span>
        {verified > 0 && <span className="text-emerald-600">✓ {verified} approved</span>}
        {rejected > 0 && <span className="text-red-500">✕ {rejected} rejected</span>}
        {pending  > 0 && <span className="text-slate-400">◦ {pending} pending</span>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {docs.map(doc => <DocRow key={doc.id} doc={doc} />)}
      </div>
    </div>
  )
}
