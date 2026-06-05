'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SubmitButton } from '@/components/SubmitButton'

const EMPLOYMENT_OPTIONS = [
  { value: 'employed', label: 'Employed' },
  { value: 'self_employed', label: 'Self-Employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'retired', label: 'Retired' },
]

export default function ProfilePage() {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    date_of_birth: '',
    employment_status: '',
    employer_name: '',
    monthly_income: '',
  })

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const [{ data: profile }, { data: cp }] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', user.id).single(),
        supabase.from('customer_profiles').select('*').eq('id', user.id).single(),
      ])

      setForm(prev => ({
        ...prev,
        full_name: profile?.full_name ?? '',
        phone: cp?.phone ?? '',
        address: cp?.address ?? '',
        city: cp?.city ?? '',
        state: cp?.state ?? '',
        zip: cp?.zip ?? '',
        date_of_birth: cp?.date_of_birth ?? '',
        employment_status: cp?.employment_status ?? '',
        employer_name: cp?.employer_name ?? '',
        monthly_income: cp?.monthly_income ? String(cp.monthly_income) : '',
      }))
      setLoading(false)
    }
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const required = ['full_name', 'phone', 'address', 'city', 'state', 'zip', 'date_of_birth', 'employment_status']
    const missing = required.filter(k => !form[k as keyof typeof form])
    if (missing.length > 0) {
      setError('Please fill in all required fields.')
      setSaving(false)
      return
    }

    const [profileRes, cpRes] = await Promise.all([
      supabase.from('profiles').update({ full_name: form.full_name }).eq('id', user.id),
      supabase.from('customer_profiles').upsert({
        id: user.id,
        phone: form.phone,
        address: form.address,
        city: form.city,
        state: form.state,
        zip: form.zip,
        date_of_birth: form.date_of_birth || null,
        employment_status: form.employment_status || null,
        employer_name: form.employer_name || null,
        monthly_income: form.monthly_income ? parseFloat(form.monthly_income) : null,
        profile_completed: true,
        updated_at: new Date().toISOString(),
      }),
    ])

    if (profileRes.error || cpRes.error) {
      setError(profileRes.error?.message ?? cpRes.error?.message ?? 'Save failed.')
    } else {
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    }

    setSaving(false)
  }

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-slate-500 text-sm mt-1">Complete all fields to unlock your application.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Personal Info */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 cb-gradient rounded-full flex items-center justify-center text-white text-xs font-bold">1</span>
            Personal Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name <span className="text-red-500">*</span></label>
              <input value={form.full_name} onChange={e => set('full_name', e.target.value)} className="input-field" placeholder="John Smith" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone <span className="text-red-500">*</span></label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} className="input-field" placeholder="(555) 000-0000" type="tel" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth <span className="text-red-500">*</span></label>
              <input value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} className="input-field" type="date" />
            </div>
          </div>
        </section>

        {/* Address */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 cb-gradient rounded-full flex items-center justify-center text-white text-xs font-bold">2</span>
            Address
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Street Address <span className="text-red-500">*</span></label>
              <input value={form.address} onChange={e => set('address', e.target.value)} className="input-field" placeholder="123 Main St" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">City <span className="text-red-500">*</span></label>
              <input value={form.city} onChange={e => set('city', e.target.value)} className="input-field" placeholder="Austin" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">State <span className="text-red-500">*</span></label>
                <input value={form.state} onChange={e => set('state', e.target.value)} className="input-field" placeholder="TX" maxLength={2} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">ZIP <span className="text-red-500">*</span></label>
                <input value={form.zip} onChange={e => set('zip', e.target.value)} className="input-field" placeholder="78701" />
              </div>
            </div>
          </div>
        </section>

        {/* Employment */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 cb-gradient rounded-full flex items-center justify-center text-white text-xs font-bold">3</span>
            Employment
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Employment Status <span className="text-red-500">*</span></label>
              <select value={form.employment_status} onChange={e => set('employment_status', e.target.value)} className="input-field">
                <option value="">Select status…</option>
                {EMPLOYMENT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {(form.employment_status === 'employed' || form.employment_status === 'self_employed') && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Employer Name</label>
                <input value={form.employer_name} onChange={e => set('employer_name', e.target.value)} className="input-field" placeholder="Acme Corp" />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Monthly Income</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                <input
                  value={form.monthly_income}
                  onChange={e => set('monthly_income', e.target.value)}
                  className="input-field pl-7"
                  placeholder="5,000"
                  type="number"
                  min="0"
                />
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>
        )}
        {success && (
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            Profile saved successfully!
          </div>
        )}

        <SubmitButton
          loading={saving}
          label="Save Profile"
          className="w-full py-3 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all disabled:opacity-60"
        />
      </form>

      <style>{`.input-field { width: 100%; padding: 0.625rem 0.875rem; border-radius: 0.75rem; border: 1px solid #E2E8F0; background: #F8FAFC; color: #0F172A; font-size: 0.875rem; outline: none; transition: all 0.15s; } .input-field:focus { border-color: #4F7FFF; box-shadow: 0 0 0 3px rgba(79,127,255,0.15); }`}</style>
    </div>
  )
}
