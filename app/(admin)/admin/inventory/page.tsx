import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient, createAdminClient } from '@/lib/supabase/server'

const PAGE_SIZE = 30

const STATUS_BADGE: Record<string, string> = {
  active:  'bg-emerald-100 text-emerald-700',
  sold:    'bg-slate-100 text-slate-500',
  removed: 'bg-red-100 text-red-500',
  unknown: 'bg-yellow-100 text-yellow-600',
}

function Pagination({ page, totalPages }: { page: number; totalPages: number }) {
  if (totalPages <= 1) return null

  const pages: (number | '...')[] = []

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push('...')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i)
    if (page < totalPages - 2) pages.push('...')
    pages.push(totalPages)
  }

  return (
    <div className="flex items-center justify-center gap-1.5 pt-2">
      {/* Prev */}
      <Link
        href={`?page=${page - 1}`}
        aria-disabled={page === 1}
        className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sm transition-all
          ${page === 1
            ? 'border-slate-100 text-slate-300 pointer-events-none'
            : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50'
          }`}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
        </svg>
      </Link>

      {/* Page numbers */}
      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`ellipsis-${i}`} className="w-9 h-9 flex items-center justify-center text-slate-400 text-sm">…</span>
        ) : (
          <Link
            key={p}
            href={`?page=${p}`}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sm font-semibold transition-all
              ${p === page
                ? 'cb-gradient text-white border-transparent shadow-md shadow-blue-200'
                : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50'
              }`}
          >
            {p}
          </Link>
        )
      )}

      {/* Next */}
      <Link
        href={`?page=${page + 1}`}
        aria-disabled={page === totalPages}
        className={`w-9 h-9 rounded-xl border flex items-center justify-center text-sm transition-all
          ${page === totalPages
            ? 'border-slate-100 text-slate-300 pointer-events-none'
            : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50'
          }`}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
        </svg>
      </Link>
    </div>
  )
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(pageParam ?? '1') || 1)
  const from = (page - 1) * PAGE_SIZE
  const to   = from + PAGE_SIZE - 1

  const db = await createAdminClient()
  const { data: profile } = await db.from('profiles').select('dealership').eq('id', user.id).single()

  // Count total for pagination
  const { count: total } = await db
    .from('vehicle_listings')
    .select('*', { count: 'exact', head: true })
    .eq('dealer_id', profile?.dealership)

  const { data: listings } = await db
    .from('vehicle_listings')
    .select('*, vehicles(*), vehicle_images(url, is_primary, sort_order)')
    .eq('dealer_id', profile?.dealership)
    .order('created_at', { ascending: false })
    .range(from, to)

  const totalPages = Math.ceil((total ?? 0) / PAGE_SIZE)
  const start = from + 1
  const end   = Math.min(from + PAGE_SIZE, total ?? 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory</h1>
          <p className="text-slate-500 text-sm mt-1">
            {total ?? 0} vehicles
            {(total ?? 0) > PAGE_SIZE && ` · showing ${start}–${end}`}
          </p>
        </div>
        <Link
          href="/admin/inventory/new"
          className="cb-gradient text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Vehicle
        </Link>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {listings?.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
            No vehicles in inventory. Add one above.
          </div>
        )}
        {listings?.map((listing: any) => {
          const v   = listing.vehicles
          const img = listing.vehicle_images?.find((i: any) => i.is_primary)
                   ?? listing.vehicle_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]
          return (
            <div key={listing.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
              {/* Image */}
              <div className="h-40 bg-slate-100 relative overflow-hidden">
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img.url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                  </div>
                )}
                <div className="absolute top-2 left-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[listing.listing_status] ?? STATUS_BADGE.unknown}`}>
                    {listing.listing_status}
                  </span>
                </div>
                {listing.vehicle_images?.length > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    {listing.vehicle_images.length} photos
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-4">
                <h3 className="font-bold text-slate-900 text-sm leading-tight">
                  {v?.year} {v?.make} {v?.model}
                  {v?.trim ? <span className="font-normal text-slate-500"> {v.trim}</span> : ''}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {[v?.exterior_color, v?.transmission, v?.drivetrain].filter(Boolean).join(' · ')}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {listing.price
                      ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(listing.price)
                      : 'No price'}
                  </span>
                  <span className="text-xs text-slate-500">
                    {listing.mileage ? `${new Intl.NumberFormat('en-US').format(listing.mileage)} mi` : '—'}
                  </span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <Link
                    href={`/admin/inventory/${listing.id}/edit`}
                    className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50 transition-all cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                    Edit Listing
                  </Link>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Pagination */}
      <Pagination page={page} totalPages={totalPages} />
    </div>
  )
}
