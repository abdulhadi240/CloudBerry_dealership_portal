import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { VehicleForm } from '@/components/VehicleForm'

export default async function EditVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { id: listingId } = await params
  const db = await createAdminClient()

  const { data: listing } = await db
    .from('vehicle_listings')
    .select('*, vehicles(*), vehicle_images(id, url, is_primary, sort_order)')
    .eq('id', listingId)
    .single()

  if (!listing) redirect('/admin/inventory')

  const v = listing.vehicles
  const images = (listing.vehicle_images ?? [])
    .sort((a: any, b: any) => a.sort_order - b.sort_order)
    .map((i: any) => ({ id: i.id, url: i.url, is_primary: i.is_primary }))

  const defaults = {
    vehicleId:      v?.id,
    listingId:      listing.id,
    vin:            v?.vin            ?? '',
    stock_number:   v?.stock_number   ?? '',
    year:           v?.year           ? String(v.year)          : '',
    make:           v?.make           ?? '',
    model:          v?.model          ?? '',
    trim:           v?.trim           ?? '',
    body_style:     v?.body_style     ?? '',
    condition:      v?.condition      ?? 'used',
    exterior_color: v?.exterior_color ?? '',
    interior_color: v?.interior_color ?? '',
    engine:         v?.engine         ?? '',
    transmission:   v?.transmission   ?? 'Automatic',
    drivetrain:     v?.drivetrain     ?? 'FWD',
    fuel_type:      v?.fuel_type      ?? 'Gasoline',
    city_mpg:       v?.city_mpg       ? String(v.city_mpg)      : '',
    highway_mpg:    v?.highway_mpg    ? String(v.highway_mpg)   : '',
    description:    v?.description    ?? '',
    price:          listing.price     ? String(listing.price)   : '',
    mileage:        listing.mileage   ? String(listing.mileage) : '',
    listing_status: listing.listing_status ?? 'active',
    detail_url:     listing.detail_url ?? '',
    images,
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/inventory" className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Edit — {v?.year} {v?.make} {v?.model}
          </h1>
          <p className="text-slate-500 text-sm">Update vehicle details, pricing, and photos.</p>
        </div>
      </div>
      <VehicleForm mode="edit" defaults={defaults} />
    </div>
  )
}
