import Link from 'next/link'
import { VehicleForm } from '@/components/VehicleForm'

export default function AddVehiclePage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/inventory" className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Add Vehicle</h1>
          <p className="text-slate-500 text-sm">Manually add a vehicle to inventory.</p>
        </div>
      </div>
      <VehicleForm mode="add" />
    </div>
  )
}
