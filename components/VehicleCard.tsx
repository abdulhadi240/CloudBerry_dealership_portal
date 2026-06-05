import type { VehicleListing } from '@/lib/types'

function formatPrice(price: number | null) {
  if (!price) return 'Call for price'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price)
}

function formatMileage(miles: number | null) {
  if (!miles) return '—'
  return new Intl.NumberFormat('en-US').format(miles) + ' mi'
}

export function VehicleCard({
  listing,
  selected,
  onSelect,
}: {
  listing: VehicleListing
  selected?: boolean
  onSelect?: () => void
}) {
  const v = listing.vehicles
  const primaryImage = listing.vehicle_images?.find(i => i.is_primary) ?? listing.vehicle_images?.[0]

  return (
    <div
      onClick={onSelect}
      className={`rounded-2xl border-2 bg-white overflow-hidden transition-all ${
        onSelect ? 'cursor-pointer hover:shadow-lg' : ''
      } ${selected ? 'border-blue-500 shadow-lg ring-2 ring-blue-200' : 'border-slate-200'}`}
    >
      <div className="relative h-44 bg-slate-100">
        {primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={primaryImage.url} alt={`${v?.year} ${v?.make} ${v?.model}`} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h10M13 16l2-4h4l2 4M13 16H9" />
            </svg>
          </div>
        )}
        {v?.condition && (
          <span className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-xs font-semibold px-2 py-0.5 rounded-full text-slate-700 capitalize">
            {v.condition === 'certified' ? 'Certified Pre-Owned' : v.condition}
          </span>
        )}
        {selected && (
          <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full p-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-bold text-slate-900 text-lg leading-tight">
          {v?.year} {v?.make} {v?.model} {v?.trim}
        </h3>

        <div className="mt-3 space-y-1 text-sm text-slate-600">
          {listing.mileage && (
            <div className="flex justify-between">
              <span>Mileage</span>
              <span className="font-medium text-slate-800">{formatMileage(listing.mileage)}</span>
            </div>
          )}
          {v?.exterior_color && (
            <div className="flex justify-between">
              <span>Color</span>
              <span className="font-medium text-slate-800">{v.exterior_color}</span>
            </div>
          )}
          {v?.transmission && (
            <div className="flex justify-between">
              <span>Trans.</span>
              <span className="font-medium text-slate-800">{v.transmission}</span>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xl font-bold text-slate-900">{formatPrice(listing.price)}</span>
          {onSelect && (
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${selected ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {selected ? 'Selected' : 'Select'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
