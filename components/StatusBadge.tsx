import type { ApplicationStatus, DocumentStatus } from '@/lib/types'

const appStatusConfig: Record<ApplicationStatus, { label: string; class: string }> = {
  pending:             { label: 'Pending',        class: 'bg-slate-100 text-slate-600' },
  documents_submitted: { label: 'Docs Submitted', class: 'bg-blue-100 text-blue-700' },
  under_review:        { label: 'Under Review',   class: 'bg-amber-100 text-amber-700' },
  approved:            { label: 'Approved',        class: 'bg-emerald-100 text-emerald-700' },
  rejected:            { label: 'Rejected',        class: 'bg-red-100 text-red-600' },
}

const docStatusConfig: Record<DocumentStatus, { label: string; class: string }> = {
  pending:  { label: 'Pending',  class: 'bg-slate-100 text-slate-600' },
  verified: { label: 'Verified', class: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Rejected', class: 'bg-red-100 text-red-600' },
}

export function AppStatusBadge({ status }: { status: ApplicationStatus }) {
  const cfg = appStatusConfig[status]
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.class}`}>
      {cfg.label}
    </span>
  )
}

export function DocStatusBadge({ status }: { status: DocumentStatus }) {
  const cfg = docStatusConfig[status]
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.class}`}>
      {cfg.label}
    </span>
  )
}
