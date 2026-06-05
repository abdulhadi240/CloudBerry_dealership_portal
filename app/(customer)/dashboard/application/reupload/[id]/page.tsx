'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { DocumentType } from '@/lib/types'

const DOC_LABELS: Record<DocumentType, string> = {
  photo_id_front:   'Photo ID (Front)',
  photo_id_back:    'Photo ID (Back)',
  proof_of_income:  'Proof of Income',
  bank_statement:   'Bank Statement',
  insurance_quote:  'Insurance Quote',
  other:            'Other Document',
}

const DOC_ICONS: Record<DocumentType, string> = {
  photo_id_front:   'M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0',
  photo_id_back:    'M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0',
  proof_of_income:  'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z',
  bank_statement:   'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  insurance_quote:  'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  other:            'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z',
}

interface RejectedDoc {
  id: string
  document_type: DocumentType
  file_name: string
  reupload_count: number
  newFile: File | null
  preview: string | null
  uploading: boolean
  done: boolean
  error: string | null
}

export default function ReuploadPage() {
  const { id: applicationId } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()
  const fileRefs = useRef<(HTMLInputElement | null)[]>([])

  const [userId, setUserId] = useState<string | null>(null)
  const [rejectedDocs, setRejectedDocs] = useState<RejectedDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUserId(user.id)

      const { data: docs } = await supabase
        .from('application_documents')
        .select('*')
        .eq('application_id', applicationId)
        .eq('status', 'rejected')

      setRejectedDocs((docs ?? []).map((d: any) => ({
        id: d.id,
        document_type: d.document_type as DocumentType,
        file_name: d.file_name,
        reupload_count: d.reupload_count ?? 0,
        newFile: null,
        preview: null,
        uploading: false,
        done: false,
        error: null,
      })))
      setLoading(false)
    }
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleFile(index: number, file: File) {
    const isImage = file.type.startsWith('image/')
    const preview = isImage ? URL.createObjectURL(file) : null
    setRejectedDocs(prev => prev.map((d, i) =>
      i === index ? { ...d, newFile: file, preview, error: null } : d
    ))
  }

  async function handleSubmit() {
    if (!userId) return
    setSubmitting(true)

    let allOk = true
    for (let i = 0; i < rejectedDocs.length; i++) {
      const doc = rejectedDocs[i]
      if (!doc.newFile) continue

      setRejectedDocs(prev => prev.map((d, idx) => idx === i ? { ...d, uploading: true } : d))

      const ext = doc.newFile.name.split('.').pop()
      const path = `${userId}/${applicationId}/${doc.document_type}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('application-documents')
        .upload(path, doc.newFile, { upsert: true })

      if (uploadErr) {
        setRejectedDocs(prev => prev.map((d, idx) => idx === i ? { ...d, uploading: false, error: uploadErr.message } : d))
        allOk = false
        continue
      }

      const { error: dbErr } = await supabase.from('application_documents').update({
        file_name: doc.newFile.name,
        storage_path: path,
        file_size: doc.newFile.size,
        mime_type: doc.newFile.type,
        status: 'pending',
        reupload_count: doc.reupload_count + 1,
        updated_at: new Date().toISOString(),
      }).eq('id', doc.id)

      if (dbErr) {
        setRejectedDocs(prev => prev.map((d, idx) => idx === i ? { ...d, uploading: false, error: dbErr.message } : d))
        allOk = false
        continue
      }

      setRejectedDocs(prev => prev.map((d, idx) => idx === i ? { ...d, uploading: false, done: true } : d))
    }

    if (allOk) {
      await supabase.from('applications').update({ status: 'documents_submitted' }).eq('id', applicationId)
      setDone(true)
    }
    setSubmitting(false)
  }

  const allFilled = rejectedDocs.every(d => d.newFile !== null || d.done)
  const anyUploaded = rejectedDocs.some(d => d.done)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto text-center pt-8 space-y-4">
        <div className="w-16 h-16 cb-gradient rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-200">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-900">Documents Re-submitted!</h2>
        <p className="text-slate-500 text-sm">The dealership will review your updated documents shortly.</p>
        <Link href={`/dashboard/application/${applicationId}`} className="inline-block mt-2 cb-gradient text-white text-sm font-semibold px-6 py-3 rounded-xl shadow-md cursor-pointer hover:opacity-95 transition-all">
          View Application
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-lg space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/dashboard/application/${applicationId}`} className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Re-upload Documents</h1>
          <p className="text-slate-500 text-sm">{rejectedDocs.length} document{rejectedDocs.length !== 1 ? 's' : ''} need to be replaced</p>
        </div>
      </div>

      {/* Banner */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-700">
        The dealership rejected the following documents. Please upload clear, legible replacements.
      </div>

      {/* Doc upload cards */}
      {rejectedDocs.map((doc, i) => (
        <div key={doc.id} className={`bg-white rounded-2xl border-2 p-5 transition-all ${
          doc.done ? 'border-emerald-200' : doc.newFile ? 'border-blue-200' : 'border-red-200'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
              doc.done ? 'bg-emerald-100' : doc.newFile ? 'cb-gradient' : 'bg-red-100'
            }`}>
              <svg className={`w-5 h-5 ${doc.done ? 'text-emerald-600' : doc.newFile ? 'text-white' : 'text-red-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={DOC_ICONS[doc.document_type]}/>
              </svg>
            </div>
            <div>
              <p className="font-semibold text-slate-900 text-sm">{DOC_LABELS[doc.document_type]}</p>
              <p className="text-xs text-red-400">Previously: {doc.file_name}</p>
            </div>
            {doc.done && (
              <span className="ml-auto text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">Uploaded ✓</span>
            )}
          </div>

          {/* Preview or drop zone */}
          {doc.newFile && !doc.done ? (
            <div className="relative rounded-xl border-2 border-blue-200 bg-blue-50/30 p-3">
              {doc.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={doc.preview} alt="" className="w-full h-28 object-cover rounded-lg" />
              ) : (
                <div className="flex items-center gap-2 py-3">
                  <div className="w-10 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <span className="text-red-600 text-[9px] font-black">PDF</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 truncate max-w-[200px]">{doc.newFile.name}</p>
                    <p className="text-xs text-slate-400">{(doc.newFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
              )}
              <button
                onClick={() => setRejectedDocs(prev => prev.map((d, idx) => idx === i ? { ...d, newFile: null, preview: null } : d))}
                className="absolute -top-2 -right-2 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm hover:bg-red-50 cursor-pointer"
              >
                <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
          ) : !doc.done ? (
            <div
              onClick={() => fileRefs.current[i]?.click()}
              className="border-2 border-dashed border-slate-200 rounded-xl py-6 flex flex-col items-center gap-2 cursor-pointer hover:border-blue-300 hover:bg-blue-50/30 transition-all"
            >
              <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
              </svg>
              <p className="text-sm text-slate-400 font-medium">Tap to upload replacement</p>
              <p className="text-xs text-slate-300">JPG, PNG, WEBP or PDF</p>
            </div>
          ) : null}

          {doc.error && <p className="mt-2 text-xs text-red-500">{doc.error}</p>}

          <input
            ref={el => { fileRefs.current[i] = el }}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(i, f) }}
          />

          {doc.uploading && (
            <div className="mt-3 flex items-center gap-2 text-xs text-blue-600 font-medium">
              <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Uploading…
            </div>
          )}
        </div>
      ))}

      {/* Submit */}
      <button
        disabled={!allFilled || submitting}
        onClick={handleSubmit}
        className="relative w-full py-3.5 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <span className={submitting ? 'opacity-0' : ''}>
          Submit Replacement{rejectedDocs.length !== 1 ? 's' : ''}
        </span>
        {submitting && (
          <span className="absolute inset-0 flex items-center justify-center">
            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          </span>
        )}
      </button>
    </div>
  )
}
