import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { AppStatusBadge, DocStatusBadge } from '@/components/StatusBadge'
import type { ApplicationDocument, DocumentType } from '@/lib/types'
import { ReviewActions } from './ReviewActions'
import { DocReview } from './DocReview'

const DOC_LABELS: Record<DocumentType, string> = {
  photo_id_front:   'Photo ID (Front)',
  photo_id_back:    'Photo ID (Back)',
  proof_of_income:  'Proof of Income',
  bank_statement:   'Bank Statement',
  insurance_quote:  'Insurance Quote',
  other:            'Other Document',
}

export default async function CustomerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ app?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = await createAdminClient()
  const { data: adminProfile } = await db.from('profiles').select('dealership, role').eq('id', user.id).single()
  if (adminProfile?.role !== 'admin') redirect('/dashboard')

  const { id: customerId } = await params
  const { app: focusAppId } = await searchParams

  const [profileRes, customerProfileRes, applicationsRes] = await Promise.all([
    db.from('profiles').select('*').eq('id', customerId).single(),
    db.from('customer_profiles').select('*').eq('id', customerId).single(),
    db
      .from('applications')
      .select('*, vehicle_listings(price, mileage, vehicles(year, make, model, trim), vehicle_images(url, is_primary))')
      .eq('customer_id', customerId)
      .eq('dealer_id', adminProfile.dealership)
      .order('created_at', { ascending: false }),
  ])

  const customer = profileRes.data
  const cp = customerProfileRes.data
  if (!customer) redirect('/admin/customers')

  const applications = applicationsRes.data ?? []
  const appIds = applications.map((a: any) => a.id)
  const { data: allDocs } = appIds.length
    ? await db.from('application_documents').select('*').in('application_id', appIds).order('created_at', { ascending: true })
    : { data: [] }

  async function getDocumentUrl(path: string) {
    const { data } = await supabase.storage.from('application-documents').createSignedUrl(path, 3600)
    return data?.signedUrl ?? null
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/customers" className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{customer.full_name ?? 'Customer'}</h1>
          <p className="text-slate-500 text-sm">{customer.email}</p>
        </div>
      </div>

      {/* Customer info grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide text-slate-500">Personal</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Full Name</dt><dd className="font-medium text-slate-800">{customer.full_name ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd className="font-medium text-slate-800">{customer.email}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Phone</dt><dd className="font-medium text-slate-800">{cp?.phone ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Date of Birth</dt><dd className="font-medium text-slate-800">{cp?.date_of_birth ?? '—'}</dd></div>
          </dl>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide text-slate-500">Address &amp; Employment</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Address</dt><dd className="font-medium text-slate-800 text-right">{cp ? `${cp.address}, ${cp.city} ${cp.state} ${cp.zip}` : '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Employment</dt><dd className="font-medium text-slate-800 capitalize">{cp?.employment_status?.replace('_', ' ') ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Employer</dt><dd className="font-medium text-slate-800">{cp?.employer_name ?? '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Monthly Income</dt><dd className="font-medium text-slate-800">{cp?.monthly_income ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(cp.monthly_income) : '—'}</dd></div>
          </dl>
        </div>
      </div>

      {/* Application switcher — when viewing a specific app show only that one, with a link to see all */}
      {focusAppId && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">Showing selected application</p>
          <Link href={`/admin/customers/${customerId}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">
            View all applications →
          </Link>
        </div>
      )}

      {applications
        .filter((app: any) => !focusAppId || app.id === focusAppId)
        .map((app: any) => {
        const docs = (allDocs ?? []).filter((d: ApplicationDocument) => d.application_id === app.id)
        const v = app.vehicle_listings?.vehicles
        const listing = app.vehicle_listings

        return (
          <div key={app.id} id={app.id} className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900">{v ? `${v.year} ${v.make} ${v.model} ${v.trim ?? ''}` : 'Vehicle Application'}</h2>
                {listing?.price && (
                  <p className="text-slate-500 text-sm">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(listing.price)}</p>
                )}
              </div>
              <AppStatusBadge status={app.status} />
            </div>

            {/* Documents — with per-doc approve/reject */}
            <div className="p-5">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">Documents</h3>
              <DocReview docs={docs} />
            </div>

            {/* Review actions */}
            <ReviewActions applicationId={app.id} currentStatus={app.status} currentNotes={app.admin_notes ?? ''} />
          </div>
        )
      })}

      {applications.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
          This customer has not submitted any applications yet.
        </div>
      )}
    </div>
  )
}
