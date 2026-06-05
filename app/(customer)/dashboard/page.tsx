import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ApplicationsList } from './ApplicationsList'
import type { Application, ApplicationDocument, DocumentType } from '@/lib/types'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ car_id?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const params = await searchParams
  const carId = params.car_id

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  const { data: customerProfile } = await supabase.from('customer_profiles').select('*').eq('id', user.id).single()

  const { data: applications } = await supabase
    .from('applications')
    .select('*, vehicle_listings(*, vehicles(*), vehicle_images(*))')
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false })

  const appIds = (applications ?? []).map((a: Application) => a.id)
  const { data: allDocs } = appIds.length
    ? await supabase.from('application_documents').select('*').in('application_id', appIds)
    : { data: [] }

  const profileComplete = customerProfile?.profile_completed

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
        </h1>
        <p className="text-slate-500 text-sm mt-1">Track your vehicle applications and documents.</p>
      </div>

      {/* Profile incomplete warning */}
      {!profileComplete && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <svg className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-800">Complete your profile first</p>
            <p className="text-sm text-amber-700 mt-0.5">Fill in your personal details before starting an application.</p>
          </div>
          <Link href="/dashboard/profile" className="text-sm font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors flex-shrink-0 cursor-pointer">
            Complete →
          </Link>
        </div>
      )}

      {/* CTA */}
      {profileComplete && (
        <div className="cb-gradient rounded-2xl p-6 text-white">
          <h2 className="font-bold text-lg">Ready to apply?</h2>
          <p className="text-white/80 text-sm mt-1">
            {carId ? 'Your vehicle has been pre-selected.' : 'Browse inventory and start your financing application.'}
          </p>
          <Link
            href={`/dashboard/application${carId ? `?car_id=${carId}` : ''}`}
            className="mt-4 inline-flex items-center gap-2 bg-white text-blue-600 font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-blue-50 transition-colors cursor-pointer"
          >
            Start Application
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      )}

      {/* Applications with filter tabs */}
      <ApplicationsList
        applications={applications ?? []}
        allDocs={allDocs ?? []}
        profileComplete={!!profileComplete}
      />
    </div>
  )
}
