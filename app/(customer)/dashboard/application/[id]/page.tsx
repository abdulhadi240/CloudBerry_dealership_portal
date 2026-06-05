import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { AppStatusBadge, DocStatusBadge } from '@/components/StatusBadge'
import type { ApplicationDocument, DocumentType } from '@/lib/types'

const DOC_LABELS: Record<DocumentType, string> = {
  photo_id_front:   'Photo ID (Front)',
  photo_id_back:    'Photo ID (Back)',
  proof_of_income:  'Proof of Income',
  bank_statement:   'Bank Statement',
  insurance_quote:  'Insurance Quote',
  other:            'Other Document',
}

export default async function ApplicationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ submitted?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { id } = await params
  const { submitted } = await searchParams

  const { data: app } = await supabase
    .from('applications')
    .select('*, vehicle_listings(*, vehicles(*), vehicle_images(*))')
    .eq('id', id)
    .eq('customer_id', user.id)
    .single()

  if (!app) redirect('/dashboard')

  const { data: docs } = await supabase
    .from('application_documents')
    .select('*')
    .eq('application_id', id)
    .order('created_at', { ascending: true })

  const listing = app.vehicle_listings as any
  const v = listing?.vehicles
  const primaryImage = listing?.vehicle_images?.find((i: any) => i.is_primary) ?? listing?.vehicle_images?.[0]

  const statusMessages: Record<string, string> = {
    pending: 'Your application has been created. Please upload all required documents.',
    documents_submitted: 'Your documents have been submitted. The dealership is reviewing your application.',
    under_review: 'The dealership is reviewing your application. We\'ll notify you of any updates.',
    approved: 'Congratulations! Your application has been approved. The dealership will contact you shortly.',
    rejected: 'Unfortunately your application was not approved at this time. Please contact the dealership for details.',
  }

  return (
    <div className="max-w-2xl space-y-6">
      {submitted === '1' && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-blue-800">Application submitted successfully! The dealership will review your documents shortly.</p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {v ? `${v.year} ${v.make} ${v.model}` : 'Application'}
          </h1>
          <p className="text-slate-500 text-sm">Application #{id.slice(0, 8).toUpperCase()}</p>
        </div>
        <div className="ml-auto">
          <AppStatusBadge status={app.status} />
        </div>
      </div>

      {/* Status message */}
      <div className={`rounded-2xl p-4 text-sm ${
        app.status === 'approved' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' :
        app.status === 'rejected' ? 'bg-red-50 border border-red-100 text-red-700' :
        'bg-blue-50 border border-blue-100 text-blue-800'
      }`}>
        {statusMessages[app.status]}
      </div>

      {/* Vehicle */}
      {listing && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {primaryImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={primaryImage.url} alt="" className="w-full h-40 object-cover" />
          )}
          <div className="p-5">
            <h2 className="font-bold text-slate-900">{v?.year} {v?.make} {v?.model} {v?.trim}</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-slate-600">
              {listing.mileage && <div><span className="text-slate-400">Mileage</span><br /><span className="font-medium text-slate-800">{new Intl.NumberFormat('en-US').format(listing.mileage)} mi</span></div>}
              {listing.price && <div><span className="text-slate-400">Price</span><br /><span className="font-bold text-slate-900">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(listing.price)}</span></div>}
              {v?.condition && <div><span className="text-slate-400">Condition</span><br /><span className="font-medium text-slate-800 capitalize">{v.condition === 'certified' ? 'Certified Pre-Owned' : v.condition}</span></div>}
              {v?.exterior_color && <div><span className="text-slate-400">Color</span><br /><span className="font-medium text-slate-800">{v.exterior_color}</span></div>}
            </div>
          </div>
        </div>
      )}

      {/* Admin notes */}
      {app.admin_notes && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
          <p className="text-sm font-semibold text-blue-800 mb-1">Note from Dealership</p>
          <p className="text-sm text-blue-700">{app.admin_notes}</p>
        </div>
      )}

      {/* Documents */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Documents</h2>
          {docs && docs.length > 0 && (
            <div className="flex items-center gap-2 text-xs font-semibold">
              {docs.filter((d: ApplicationDocument) => d.status === 'verified').length > 0 && (
                <span className="text-blue-600">
                  ✓ {docs.filter((d: ApplicationDocument) => d.status === 'verified').length} approved
                </span>
              )}
              {docs.filter((d: ApplicationDocument) => d.status === 'rejected').length > 0 && (
                <span className="text-red-500">
                  ✕ {docs.filter((d: ApplicationDocument) => d.status === 'rejected').length} rejected
                </span>
              )}
            </div>
          )}
        </div>
        <div className="p-4 space-y-2">
          {docs && docs.length > 0 ? (
            docs.map((doc: ApplicationDocument) => (
              <div key={doc.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                doc.status === 'verified' ? 'bg-emerald-50 border-emerald-200' :
                doc.status === 'rejected' ? 'bg-red-50 border-red-200' :
                'bg-slate-50 border-slate-100'
              }`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  doc.status === 'verified' ? 'bg-emerald-100' :
                  doc.status === 'rejected' ? 'bg-red-100' : 'bg-white border border-slate-200'
                }`}>
                  {doc.status === 'verified' ? (
                    <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
                    </svg>
                  ) : doc.status === 'rejected' ? (
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{DOC_LABELS[doc.document_type]}</p>
                  <p className="text-xs text-slate-500 truncate">{doc.file_name}</p>
                </div>
                <DocStatusBadge status={doc.status} />
              </div>
            ))
          ) : (
            <p className="text-slate-500 text-sm text-center py-4">No documents uploaded yet.</p>
          )}
        </div>
      </div>

      {/* Re-upload rejected documents */}
      {docs && docs.some((d: ApplicationDocument) => d.status === 'rejected') && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
          <p className="text-sm font-semibold text-red-700 mb-1">Action required</p>
          <p className="text-sm text-red-600 mb-3">
            {docs.filter((d: ApplicationDocument) => d.status === 'rejected').length} document{docs.filter((d: ApplicationDocument) => d.status === 'rejected').length > 1 ? 's were' : ' was'} rejected. Please re-upload the correct file{docs.filter((d: ApplicationDocument) => d.status === 'rejected').length > 1 ? 's' : ''}.
          </p>
          <Link
            href={`/dashboard/application/reupload/${id}`}
            className="inline-flex items-center gap-2 cb-gradient text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-md shadow-blue-200 hover:opacity-95 transition-all cursor-pointer"
          >
            Re-upload Documents →
          </Link>
        </div>
      )}

      {/* Upload additional (for pending only) */}
      {docs && docs.length > 0 && !docs.some((d: ApplicationDocument) => d.status === 'rejected') &&
        (app.status === 'pending' || app.status === 'documents_submitted') && (
        <Link
          href={`/dashboard/application?car_id=${app.listing_id}`}
          className="block text-center w-full py-3 rounded-xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-blue-400 hover:text-blue-600 text-sm font-medium transition-all cursor-pointer"
        >
          + Upload additional documents
        </Link>
      )}
    </div>
  )
}
