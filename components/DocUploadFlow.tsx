'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import type { DocumentType } from '@/lib/types'

const DOC_STEPS: { type: DocumentType; label: string; description: string; icon: string }[] = [
  {
    type: 'photo_id_front',
    label: 'Photo ID — Front',
    description: 'Clear photo of the front of your driver\'s license or government-issued ID',
    icon: 'M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0',
  },
  {
    type: 'photo_id_back',
    label: 'Photo ID — Back',
    description: 'Clear photo of the back of your driver\'s license or government-issued ID',
    icon: 'M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0',
  },
  {
    type: 'proof_of_income',
    label: 'Proof of Income',
    description: 'Recent pay stub, W-2, or last 2 years of tax returns',
    icon: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z',
  },
  {
    type: 'bank_statement',
    label: 'Bank Statement',
    description: 'Last 2–3 months of bank statements from your primary account',
    icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  },
]

interface FileState {
  file: File
  preview: string | null
  type: 'image' | 'pdf'
}

interface DocUploadFlowProps {
  onComplete: (files: { type: DocumentType; file: File }[]) => void
  onCancel: () => void
  uploading: boolean
  uploadError?: string
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function PdfPreview({ name, size }: { name: string; size: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-4 animate-fadein">
      <div className="relative">
        <div className="w-20 h-24 bg-red-50 border-2 border-red-200 rounded-xl flex flex-col items-center justify-center shadow-sm">
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center shadow">
            <span className="text-white text-[9px] font-black tracking-tight">PDF</span>
          </div>
          <svg className="w-8 h-8 text-red-400 mt-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold text-slate-800 max-w-[200px] truncate">{name}</p>
        <p className="text-xs text-slate-400 mt-0.5">{formatBytes(size)}</p>
      </div>
    </div>
  )
}

function ImagePreview({ src, name, size }: { src: string; name: string; size: number }) {
  return (
    <div className="flex flex-col items-center gap-3 py-2 animate-fadein">
      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-200 shadow-lg shadow-emerald-100 w-full max-w-xs mx-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={name} className="w-full h-40 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
          <p className="text-white text-xs font-medium truncate max-w-[160px]">{name}</p>
          <p className="text-white/80 text-xs">{formatBytes(size)}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-emerald-600">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
        <span className="text-sm font-semibold">Looks good!</span>
      </div>
    </div>
  )
}

function DropZone({ onFile, dragActive, setDragActive }: {
  onFile: (f: File) => void
  dragActive: boolean
  setDragActive: (v: boolean) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragActive(false)
    const f = e.dataTransfer.files[0]
    if (f) onFile(f)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    setDragActive(true)
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`
        relative w-full rounded-2xl border-2 border-dashed cursor-pointer select-none
        flex flex-col items-center justify-center gap-4 py-10 px-6
        transition-all duration-300
        ${dragActive
          ? 'border-blue-400 bg-blue-50 scale-[1.01] shadow-lg shadow-blue-100'
          : 'border-slate-300 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-md'
        }
      `}
    >
      {/* Animated upload icon */}
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 ${
        dragActive ? 'cb-gradient scale-110 shadow-lg shadow-blue-300/50' : 'bg-slate-100'
      }`}>
        <svg
          className={`w-8 h-8 transition-all duration-300 ${dragActive ? 'text-white -translate-y-0.5' : 'text-slate-400'}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
      </div>

      <div className="text-center space-y-1">
        <p className={`text-sm font-semibold transition-colors ${dragActive ? 'text-blue-600' : 'text-slate-700'}`}>
          {dragActive ? 'Drop it here!' : 'Drag & drop your file here'}
        </p>
        <p className="text-xs text-slate-400">or <span className="text-blue-500 underline underline-offset-2">click to browse</span></p>
        <p className="text-[11px] text-slate-400 pt-1">JPG, PNG, WEBP or PDF · Max 10 MB</p>
      </div>

      {/* Animated corner dots when drag active */}
      {dragActive && (
        <>
          <span className="absolute top-3 left-3 w-2 h-2 rounded-full bg-blue-400 animate-ping" />
          <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-blue-400 animate-ping" style={{ animationDelay: '150ms' }} />
          <span className="absolute bottom-3 left-3 w-2 h-2 rounded-full bg-blue-400 animate-ping" style={{ animationDelay: '300ms' }} />
          <span className="absolute bottom-3 right-3 w-2 h-2 rounded-full bg-blue-400 animate-ping" style={{ animationDelay: '450ms' }} />
        </>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f) }}
      />
    </div>
  )
}

export function DocUploadFlow({ onComplete, onCancel, uploading, uploadError }: DocUploadFlowProps) {
  const [stepIdx, setStepIdx] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const [fileState, setFileState] = useState<FileState | null>(null)
  const [collected, setCollected] = useState<{ type: DocumentType; file: File }[]>([])
  const [exiting, setExiting] = useState(false)
  const [entering, setEntering] = useState(false)

  const step = DOC_STEPS[stepIdx]
  const isLast = stepIdx === DOC_STEPS.length - 1

  function handleFile(f: File) {
    const isImage = f.type.startsWith('image/')
    const preview = isImage ? URL.createObjectURL(f) : null
    setFileState({ file: f, preview, type: isImage ? 'image' : 'pdf' })
  }

  function handleRemove() {
    if (fileState?.preview) URL.revokeObjectURL(fileState.preview)
    setFileState(null)
  }

  function handleNext() {
    if (!fileState) return
    const next = [...collected, { type: step.type, file: fileState.file }]
    setCollected(next)
    if (fileState.preview) URL.revokeObjectURL(fileState.preview)
    setFileState(null)

    if (isLast) {
      onComplete(next)
      return
    }

    animateTo(stepIdx + 1, 'forward')
  }

  function handleBack() {
    if (stepIdx === 0) { onCancel(); return }
    // Clear current file without saving
    if (fileState?.preview) URL.revokeObjectURL(fileState.preview)

    // Restore the previous step's file
    const prev = collected[stepIdx - 1]
    const restoredPreview = prev?.file.type.startsWith('image/')
      ? URL.createObjectURL(prev.file)
      : null

    animateTo(stepIdx - 1, 'back')
    setCollected(c => c.slice(0, -1))
    setFileState(prev ? { file: prev.file, preview: restoredPreview, type: prev.file.type.startsWith('image/') ? 'image' : 'pdf' } : null)
  }

  function goToStep(idx: number) {
    if (idx >= stepIdx || uploading) return // can only go back
    if (fileState?.preview) URL.revokeObjectURL(fileState.preview)

    const target = collected[idx]
    const restoredPreview = target?.file.type.startsWith('image/')
      ? URL.createObjectURL(target.file)
      : null

    animateTo(idx, 'back')
    setCollected(c => c.slice(0, idx))
    setFileState(target ? { file: target.file, preview: restoredPreview, type: target.file.type.startsWith('image/') ? 'image' : 'pdf' } : null)
  }

  function animateTo(idx: number, direction: 'forward' | 'back') {
    setExiting(true)
    setTimeout(() => {
      setDragActive(false)
      setStepIdx(idx)
      setExiting(false)
      setEntering(true)
      setTimeout(() => setEntering(false), 400)
    }, 280)
  }

  // Cleanup on unmount
  useEffect(() => () => { if (fileState?.preview) URL.revokeObjectURL(fileState.preview) }, [])

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm animate-fadebackdrop"
        onClick={!uploading ? onCancel : undefined}
      />

      {/* Modal — slides up */}
      <div className="fixed inset-x-0 bottom-0 z-50 animate-slideup sm:inset-0 sm:flex sm:items-center sm:justify-center sm:p-6">
        <div
          className={`
            relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl
            flex flex-col overflow-hidden
            transition-all duration-280
            ${exiting ? 'opacity-0 translate-x-4' : entering ? 'opacity-0 -translate-x-4' : 'opacity-100 translate-x-0'}
          `}
          onClick={e => e.stopPropagation()}
        >
          {/* Progress bar */}
          <div className="h-1 bg-slate-100">
            <div
              className="h-full cb-gradient transition-all duration-500 ease-out"
              style={{ width: `${((stepIdx + 1) / DOC_STEPS.length) * 100}%` }}
            />
          </div>

          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-3">
                {/* Back / close button */}
                {!uploading && (
                  <button
                    onClick={stepIdx === 0 ? onCancel : handleBack}
                    className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors flex-shrink-0"
                  >
                    <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {stepIdx === 0
                        ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                      }
                    </svg>
                  </button>
                )}
                <div>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
                    Step {stepIdx + 1} of {DOC_STEPS.length}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 leading-tight">{step.label}</h2>
                </div>
              </div>
              {/* Step icon */}
              <div className="w-10 h-10 cb-gradient rounded-xl flex items-center justify-center flex-shrink-0 shadow-md shadow-blue-200">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={step.icon} />
                </svg>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-4">{step.description}</p>

            {/* Drop zone or preview */}
            {!fileState ? (
              <DropZone onFile={handleFile} dragActive={dragActive} setDragActive={setDragActive} />
            ) : (
              <div className="relative">
                <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/30 p-4">
                  {fileState.type === 'image' && fileState.preview
                    ? <ImagePreview src={fileState.preview} name={fileState.file.name} size={fileState.file.size} />
                    : <PdfPreview name={fileState.file.name} size={fileState.file.size} />
                  }
                </div>
                <button
                  onClick={handleRemove}
                  className="absolute -top-2.5 -right-2.5 w-7 h-7 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm hover:bg-red-50 hover:border-red-200 transition-colors group"
                >
                  <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}

            {/* Step dots — click to go back to a completed step */}
            <div className="flex items-center justify-center gap-2 my-5">
              {DOC_STEPS.map((d, i) => (
                <button
                  key={i}
                  onClick={() => goToStep(i)}
                  disabled={i >= stepIdx || uploading}
                  title={i < stepIdx ? `Back to ${d.label}` : d.label}
                  className={`rounded-full transition-all duration-300 ${
                    i < stepIdx
                      ? 'w-2 h-2 bg-emerald-400 hover:bg-emerald-500 cursor-pointer hover:scale-125'
                      : i === stepIdx
                        ? 'w-5 h-2 cb-gradient cursor-default'
                        : 'w-2 h-2 bg-slate-200 cursor-default'
                  }`}
                />
              ))}
            </div>

            {/* Upload error */}
            {uploadError && !uploading && (
              <div className="mb-3 flex items-start gap-2.5 bg-red-50 border border-red-100 rounded-xl px-4 py-3 animate-fadein">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-semibold text-red-700">Upload failed</p>
                  <p className="text-xs text-red-500 mt-0.5">{uploadError}</p>
                </div>
              </div>
            )}

            {/* Uploading progress indicator */}
            {uploading && (
              <div className="mb-3 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 animate-fadein">
                <div className="flex items-center gap-2.5">
                  <svg className="animate-spin w-4 h-4 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  <p className="text-sm font-semibold text-blue-700">Uploading your documents…</p>
                </div>
                <p className="text-xs text-blue-500 mt-1 ml-6">Please don&apos;t close this window.</p>
              </div>
            )}

            {/* Action button */}
            <button
              disabled={!fileState || uploading}
              onClick={handleNext}
              className={`
                relative w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer disabled:cursor-not-allowed
                ${fileState && !uploading
                  ? 'cb-gradient text-white shadow-lg shadow-blue-500/25 hover:opacity-95 active:scale-[0.98]'
                  : 'bg-slate-100 text-slate-400'
                }
              `}
            >
              <span className={uploading ? 'opacity-0' : 'opacity-100'}>
                {isLast ? 'Submit All Documents' : `Continue to ${DOC_STEPS[stepIdx + 1]?.label} →`}
              </span>
              {uploading && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadebackdrop { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideup { from { transform: translateY(100%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes fadein { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: translateY(0) } }
        .animate-fadebackdrop { animation: fadebackdrop 0.2s ease-out }
        .animate-slideup { animation: slideup 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) }
        .animate-fadein { animation: fadein 0.3s ease-out }
        @media (min-width: 640px) {
          .animate-slideup { animation: fadein 0.25s ease-out }
        }
      `}</style>
    </>
  )
}
