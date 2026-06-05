import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { AppStatusBadge } from '@/components/StatusBadge'
import type { Application } from '@/lib/types'

function StatCard({ label, value, href, color }: { label: string; value: number; href: string; color: string }) {
  return (
    <Link href={href} className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-all group">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
      <p className="text-xs text-slate-400 mt-1 group-hover:text-blue-500 transition-colors">View all →</p>
    </Link>
  )
}

export default async function AdminOverviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = await createAdminClient()
  const { data: profile } = await db.from('profiles').select('dealership').eq('id', user.id).single()
  const dealerId = profile?.dealership

  const [applicationsRes, customersRes, inventoryRes, pendingDocsRes] = await Promise.all([
    db.from('applications').select('*', { count: 'exact', head: true }).eq('dealer_id', dealerId),
    db.from('profiles').select('*', { count: 'exact', head: true }).eq('dealership', dealerId).eq('role', 'user'),
    db.from('vehicle_listings').select('*', { count: 'exact', head: true }).eq('dealer_id', dealerId).eq('listing_status', 'active'),
    db.from('applications').select('*', { count: 'exact', head: true }).eq('dealer_id', dealerId).eq('status', 'documents_submitted'),
  ])

  const { data: recentApps } = await db
    .from('applications')
    .select('*, profiles!applications_customer_id_fkey(full_name, email), vehicle_listings(*, vehicles(year, make, model))')
    .eq('dealer_id', dealerId)
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Overview</h1>
        <p className="text-slate-500 text-sm mt-1">Your dealership at a glance.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Applications" value={applicationsRes.count ?? 0} href="/admin/applications" color="text-blue-600" />
        <StatCard label="Needs Review" value={pendingDocsRes.count ?? 0} href="/admin/applications" color="text-amber-600" />
        <StatCard label="Customers" value={customersRes.count ?? 0} href="/admin/customers" color="text-slate-900" />
        <StatCard label="Active Inventory" value={inventoryRes.count ?? 0} href="/admin/inventory" color="text-blue-600" />
      </div>

      {/* Recent applications */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Applications</h2>
          <Link href="/admin/applications" className="text-sm text-blue-600 hover:text-blue-700 font-medium">View all</Link>
        </div>
        <div className="divide-y divide-slate-100">
          {recentApps?.length === 0 && (
            <p className="text-slate-500 text-sm text-center py-8">No applications yet.</p>
          )}
          {recentApps?.map((app: any) => {
            const customer = app.profiles
            const v = app.vehicle_listings?.vehicles
            return (
              <Link key={app.id} href={`/admin/applications#${app.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
                <div className="w-9 h-9 cb-gradient rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {(customer?.full_name ?? customer?.email ?? '?')[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800">{customer?.full_name ?? customer?.email ?? 'Unknown'}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {v ? `${v.year} ${v.make} ${v.model}` : 'No vehicle selected'}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <AppStatusBadge status={app.status} />
                  <span className="text-xs text-slate-400 hidden sm:block">{new Date(app.created_at).toLocaleDateString()}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/admin/customers/new" className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-10 h-10 cb-gradient rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-slate-800">Invite Customer</p>
            <p className="text-xs text-slate-500 mt-0.5">Send portal access to a new customer</p>
          </div>
        </Link>
        <Link href="/admin/inventory/new" className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-slate-800">Add Vehicle</p>
            <p className="text-xs text-slate-500 mt-0.5">Manually add a car to inventory</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
