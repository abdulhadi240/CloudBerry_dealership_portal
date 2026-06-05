'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { SubmitButton } from '@/components/SubmitButton'

export default function InviteCustomerPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [carId, setCarId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await fetch('/api/admin/invite-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, listing_id: carId || null }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error ?? 'Failed to send invitation.')
    } else {
      setDone(true)
    }
    setLoading(false)
  }

  if (done) {
    return (
      <div className="max-w-md space-y-6">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center">
          <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="font-bold text-emerald-800 text-lg">Invitation sent!</h2>
          <p className="text-emerald-700 text-sm mt-1">
            An email has been sent to <strong>{email}</strong> with a link to set their password and access the portal.
          </p>
          <div className="flex gap-3 mt-5">
            <button onClick={() => { setDone(false); setEmail(''); setCarId('') }} className="flex-1 py-2.5 rounded-xl border border-emerald-300 text-emerald-700 text-sm font-semibold hover:bg-emerald-100 transition-colors">
              Invite another
            </button>
            <Link href="/admin/customers" className="flex-1 py-2.5 rounded-xl cb-gradient text-white text-sm font-semibold text-center hover:opacity-95 transition-all">
              View customers
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/customers" className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition-colors">
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invite Customer</h1>
          <p className="text-slate-500 text-sm mt-0.5">Send portal access to a new customer.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Customer Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="customer@example.com"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Vehicle Listing ID <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={carId}
              onChange={e => setCarId(e.target.value)}
              placeholder="Pre-select a vehicle for this customer…"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            <p className="text-xs text-slate-400 mt-1.5">The customer&apos;s portal link will include this vehicle pre-selected.</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="hidden"
          />
          <SubmitButton
            loading={loading}
            label="Send Invitation"
            className="w-full py-3 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all disabled:opacity-60"
          />
        </form>
      </div>
    </div>
  )
}
