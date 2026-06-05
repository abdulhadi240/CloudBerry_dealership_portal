'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { VehicleCard } from '@/components/VehicleCard'
import { DocUploadFlow } from '@/components/DocUploadFlow'
import type { VehicleListing, DocumentType } from '@/lib/types'

export default function NewApplicationPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const carIdParam = searchParams.get('car_id')
  const supabase = createClient()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [userId, setUserId] = useState<string | null>(null)
  const [dealerId, setDealerId] = useState<string | null>(null)
  const [listings, setListings] = useState<VehicleListing[]>([])
  const [selectedListings, setSelectedListings] = useState<VehicleListing[]>([])
  const [loadingListings, setLoadingListings] = useState(true)
  const [applicationId, setApplicationId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [showUploadFlow, setShowUploadFlow] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUserId(user.id)

      const { data: profile } = await supabase.from('profiles').select('dealership').eq('id', user.id).single()
      const dId = profile?.dealership
      setDealerId(dId)

      if (dId) {
        const { data } = await supabase
          .from('vehicle_listings')
          .select('*, vehicles(*), vehicle_images(*)')
          .eq('dealer_id', dId)
          .eq('listing_status', 'active')
          .order('created_at', { ascending: false })
          .limit(20)

        setListings(data ?? [])

        if (carIdParam && data) {
          const match = data.find((l: VehicleListing) => l.id === carIdParam || l.vehicle_id === carIdParam)
          if (match) setSelectedListings([match])
        }
      }
      setLoadingListings(false)
    }
    init()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function createApplication() {
    if (!userId || !dealerId || selectedListings.length === 0) return
    setSubmitError('')

    // Create one application per selected vehicle
    const { data, error } = await supabase.from('applications').insert(
      selectedListings.map(l => ({
        customer_id: userId,
        dealer_id: dealerId,
        vehicle_id: l.vehicle_id,
        listing_id: l.id,
        status: 'pending',
      }))
    ).select('id')

    if (error || !data?.length) { setSubmitError(error?.message ?? 'Failed to create application'); return }
    // Use first application ID for the document upload (docs are shared across all selected cars)
    setApplicationId(data[0].id)
    setStep(3)
    setShowUploadFlow(true)
  }

  async function handleDocsComplete(files: { type: DocumentType; file: File }[]) {
    if (!applicationId || !userId) return
    setSubmitting(true)
    setUploadError('')

    for (const { type, file } of files) {
      const ext = file.name.split('.').pop()
      const path = `${userId}/${applicationId}/${type}.${ext}`

      const { error: uploadErr } = await supabase.storage
        .from('application-documents')
        .upload(path, file, { upsert: true })

      if (uploadErr) {
        setUploadError(uploadErr.message)
        setSubmitting(false)
        return // stays inside the modal — error shown above the button
      }

      const { error: dbErr } = await supabase.from('application_documents').insert({
        application_id: applicationId,
        customer_id: userId,
        document_type: type,
        file_name: file.name,
        storage_path: path,
        file_size: file.size,
        mime_type: file.type,
      })

      if (dbErr) {
        setUploadError(dbErr.message)
        setSubmitting(false)
        return
      }
    }

    await supabase.from('applications').update({ status: 'documents_submitted' }).eq('id', applicationId)
    setSubmitting(false)
    setShowUploadFlow(false)
    setShowSuccess(true) // open success dialog instead of immediately navigating
  }

  return (
    <div className="max-w-2xl">
      {/* Step indicator */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">New Application</h1>
        <div className="flex items-center gap-2 mt-3">
          {[1, 2, 3].map(s => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                step >= s ? 'cb-gradient text-white' : 'bg-slate-100 text-slate-400'
              }`}>{s}</div>
              {s < 3 && <div className={`h-0.5 w-12 rounded-full transition-all ${step > s ? 'bg-blue-500' : 'bg-slate-200'}`} />}
            </div>
          ))}
          <span className="text-sm text-slate-500 ml-2">
            {step === 1 ? 'Select Vehicle' : step === 2 ? 'Confirm' : 'Upload Documents'}
          </span>
        </div>
      </div>

      {/* ── Step 1: Vehicle Selection ── */}
      {step === 1 && (
        <div className="space-y-4 pb-28">
          <p className="text-slate-600 text-sm">Select the vehicle you&apos;re interested in financing.</p>

          {loadingListings ? (
            <div className="flex items-center justify-center h-32">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : listings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              No vehicles currently listed. Contact your dealership.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {listings.map(l => (
                <VehicleCard
                  key={l.id}
                  listing={l}
                  selected={selectedListings.some(s => s.id === l.id)}
                  onSelect={() =>
                    setSelectedListings(prev =>
                      prev.some(s => s.id === l.id)
                        ? prev.filter(s => s.id !== l.id)
                        : [...prev, l]
                    )
                  }
                />
              ))}
            </div>
          )}

          {/* Sticky continue bar */}
          <div className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-300 ease-out ${
            selectedListings.length > 0 ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
          }`}>
            <div className="bg-white border-t border-slate-200 shadow-2xl px-4 py-4">
              <div className="max-w-2xl mx-auto">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  {selectedListings.map(l => (
                    <div key={l.id} className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5">
                      <p className="text-xs font-semibold text-blue-800 truncate max-w-[140px]">
                        {l.vehicles?.year} {l.vehicles?.make} {l.vehicles?.model}
                      </p>
                      <button
                        onClick={() => setSelectedListings(prev => prev.filter(s => s.id !== l.id))}
                        className="text-blue-400 hover:text-blue-600 flex-shrink-0"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setStep(2)}
                  className="w-full py-3.5 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/30 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Continue with {selectedListings.length} vehicle{selectedListings.length > 1 ? 's' : ''} →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Step 2: Confirm ── */}
      {step === 2 && selectedListings.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            {selectedListings.length === 1
              ? 'Confirm your selected vehicle.'
              : `You've selected ${selectedListings.length} vehicles. One application will be created for each.`}
          </p>

          <div className="space-y-3">
            {selectedListings.map(l => (
              <VehicleCard key={l.id} listing={l} />
            ))}
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-sm text-blue-800">
            <p className="font-semibold mb-0.5">Pre-qualification</p>
            <p className="text-blue-600 text-xs">Final approval is subject to document review by the dealership.</p>
          </div>

          {submitError && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{submitError}</div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition-all cursor-pointer">
              ← Back
            </button>
            <button onClick={createApplication} className="flex-1 py-3 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all cursor-pointer">
              Submit Application{selectedListings.length > 1 ? 's' : ''}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Upload docs landing state (modal closed) ── */}
      {step === 3 && !showUploadFlow && (
        <div className="space-y-4">
          <button
            onClick={() => setStep(2)}
            className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
            Back to vehicle
          </button>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm">
            <div className="w-14 h-14 cb-gradient rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-300/40">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <h2 className="font-bold text-slate-900 text-lg">Upload Your Documents</h2>
            <p className="text-slate-500 text-sm mt-1 mb-5">
              You&apos;ll upload 4 documents one at a time.<br />We&apos;ll guide you through each step.
            </p>
            <div className="grid grid-cols-2 gap-2 mb-6 text-left">
              {['Photo ID (Front)', 'Photo ID (Back)', 'Proof of Income', 'Bank Statement'].map((d, i) => (
                <div key={d} className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                  <span className="w-5 h-5 rounded-full cb-gradient text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                  <span className="text-xs font-medium text-slate-700">{d}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowUploadFlow(true)}
              className="w-full py-3.5 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 active:scale-[0.98] transition-all"
            >
              Start Uploading
            </button>
          </div>
        </div>
      )}

      {/* ── Document upload modal sequence ── */}
      {showUploadFlow && (
        <DocUploadFlow
          onComplete={handleDocsComplete}
          onCancel={() => setShowUploadFlow(false)}
          uploading={submitting}
          uploadError={uploadError}
        />
      )}

      {/* ── Success dialog ── */}
      {showSuccess && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm" />

          {/* Dialog */}
          <div className="fixed inset-x-0 bottom-0 z-50 sm:inset-0 sm:flex sm:items-center sm:justify-center sm:p-6">
            <div
              className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
              style={{ animation: 'slideup 0.35s cubic-bezier(0.34,1.56,0.64,1)' }}
            >
              {/* Blue top bar */}
              <div className="h-1.5 cb-gradient" />

              <div className="p-8 text-center">
                {/* Animated checkmark */}
                <div className="w-20 h-20 cb-gradient rounded-full flex items-center justify-center mx-auto mb-5 shadow-xl shadow-blue-300/40"
                  style={{ animation: 'scalein 0.4s cubic-bezier(0.34,1.56,0.64,1) 0.1s both' }}
                >
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>

                <h2 className="text-2xl font-bold text-slate-900 mb-2">Application Submitted!</h2>
                <p className="text-slate-500 text-sm mb-6">
                  Your documents have been received. Here&apos;s what happens next:
                </p>

                {/* Next steps */}
                <div className="text-left space-y-3 mb-7">
                  {[
                    { n: 1, title: 'Document Review', body: 'The dealership will verify your ID, income, and bank statements — usually within 1–2 business days.' },
                    { n: 2, title: 'Decision', body: 'You\'ll receive an update here and by email once a decision has been made on your application.' },
                    { n: 3, title: 'Next Steps', body: 'If approved, a team member from Capital City Used Auto Sales will reach out to arrange financing and pickup.' },
                  ].map(s => (
                    <div key={s.n} className="flex gap-3 items-start bg-slate-50 rounded-xl p-3.5">
                      <span className="w-6 h-6 cb-gradient rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5">{s.n}</span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{s.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{s.body}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => router.push(`/dashboard/application/${applicationId}`)}
                  className="w-full py-3.5 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
                >
                  View My Application
                </button>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="mt-3 w-full py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>
            </div>
          </div>

          <style>{`
            @keyframes slideup { from { transform: translateY(100%); opacity:0 } to { transform: translateY(0); opacity:1 } }
            @keyframes scalein { from { transform: scale(0.5); opacity:0 } to { transform: scale(1); opacity:1 } }
            @media (min-width:640px) { @keyframes slideup { from { opacity:0; transform:scale(0.95) } to { opacity:1; transform:scale(1) } } }
          `}</style>
        </>
      )}
    </div>
  )
}
