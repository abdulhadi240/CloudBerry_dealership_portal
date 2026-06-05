'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { ApplicationStatus } from '@/lib/types'

function ActionButton({ label, loading, disabled, onClick, className }: {
  label: string; loading: boolean; disabled: boolean; onClick: () => void; className: string
}) {
  return (
    <button onClick={onClick} disabled={disabled} className={`relative ${className}`}>
      <span className={loading ? 'opacity-0' : 'opacity-100'}>{label}</span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
        </span>
      )}
    </button>
  )
}

export function ReviewActions({ applicationId, currentStatus, currentNotes }: {
  applicationId: string; currentStatus: ApplicationStatus; currentNotes: string
}) {
  const router = useRouter()
  const supabase = createClient()
  const [notes, setNotes] = useState(currentNotes)
  const [saving, setSaving] = useState<ApplicationStatus | null>(null)
  const [savingNote, setSavingNote] = useState(false)
  const [success, setSuccess] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)

  const noteChanged = notes !== currentNotes

  async function saveNote() {
    setSavingNote(true)
    await supabase.from('applications').update({ admin_notes: notes }).eq('id', applicationId)
    setSavingNote(false)
    setNoteSaved(true)
    setTimeout(() => setNoteSaved(false), 2500)
    router.refresh()
  }

  async function updateStatus(status: ApplicationStatus) {
    setSaving(status)
    setSuccess('')
    await supabase.from('applications')
      .update({ status, admin_notes: notes, reviewed_at: new Date().toISOString() })
      .eq('id', applicationId)
    setSaving(null)
    setSuccess(status)
    router.refresh()
  }

  if (currentStatus === 'approved' || currentStatus === 'rejected') {
    return (
      <div className="px-6 pb-5">
        <div className={`rounded-xl p-3 text-sm font-medium ${
          currentStatus === 'approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-100'
        }`}>
          Application has been {currentStatus}.{currentNotes ? ` Note: ${currentNotes}` : ''}
        </div>
      </div>
    )
  }

  return (
    <div className="px-6 pb-5 pt-2 border-t border-slate-100 space-y-3">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1 cursor-pointer">Note to customer (optional)</label>
        <textarea
          value={notes}
          onChange={e => { setNotes(e.target.value); setNoteSaved(false) }}
          rows={2}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none cursor-text"
          placeholder="Add a note the customer will see…"
        />
        <div className={`overflow-hidden transition-all duration-200 ${noteChanged ? 'max-h-12 mt-2 opacity-100' : 'max-h-0 opacity-0'}`}>
          <button
            onClick={saveNote}
            disabled={savingNote}
            className="relative w-full py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-semibold hover:bg-blue-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className={savingNote ? 'opacity-0' : ''}>{noteSaved ? '✓ Note saved' : 'Update Note'}</span>
            {savingNote && (
              <span className="absolute inset-0 flex items-center justify-center">
                <svg className="animate-spin w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              </span>
            )}
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-1.5 text-sm font-medium text-blue-600">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
          </svg>
          Application marked as {success}
        </div>
      )}

      <div className="flex gap-3">
        <ActionButton
          label="Under Review"
          loading={saving === 'under_review'}
          disabled={!!saving || currentStatus === 'under_review'}
          onClick={() => updateStatus('under_review')}
          className="flex-1 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-semibold hover:bg-blue-100 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        />
        <ActionButton
          label="Reject"
          loading={saving === 'rejected'}
          disabled={!!saving}
          onClick={() => updateStatus('rejected')}
          className="flex-1 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-600 text-sm font-semibold hover:bg-red-100 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        />
        <ActionButton
          label="Approve"
          loading={saving === 'approved'}
          disabled={!!saving}
          onClick={() => updateStatus('approved')}
          className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-600 transition-colors shadow-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        />
      </div>
    </div>
  )
}
