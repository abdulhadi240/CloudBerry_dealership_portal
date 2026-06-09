'use client'

import { useState, useId } from 'react'
import { submitApplication } from '@/app/actions/submitForm'

/* ─── Constants ────────────────────────────────────────────────────── */
const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY','DC',
]
const HOUSING_TYPES = ['Own', 'Rent', 'Living with Family', 'Military', 'Other']
const VEHICLE_CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor']

/* ─── SVG Icons ────────────────────────────────────────────────────── */
const icons = {
  user: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 0 0-13.074.003Z" />
    </svg>
  ),
  home: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M9.293 2.293a1 1 0 0 1 1.414 0l7 7A1 1 0 0 1 17 11h-1v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6H3a1 1 0 0 1-.707-1.707l7-7Z" clipRule="evenodd" />
    </svg>
  ),
  briefcase: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M6 3.75A2.75 2.75 0 0 1 8.75 1h2.5A2.75 2.75 0 0 1 14 3.75v.443c.572.055 1.14.122 1.706.2C17.053 4.582 18 5.75 18 7.168v2.289c-2.394.772-5.017 1.193-7.75 1.193S4.144 10.229 1.75 9.457V7.168c0-1.418.947-2.586 2.294-2.775A41.293 41.293 0 0 1 6 4.193V3.75Zm2.5-1.25a1.25 1.25 0 0 0-1.25 1.25v.452c.887-.095 1.79-.144 2.706-.144s1.82.049 2.706.144v-.452A1.25 1.25 0 0 0 11.25 2.5h-2.5ZM10 10.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
      <path d="M3.294 13.957c-.55-.175-1.083-.374-1.594-.596A2.97 2.97 0 0 0 1.75 14.5v1.332c0 1.418.947 2.586 2.294 2.775 1.454.199 2.927.31 4.456.31h3c1.529 0 3.002-.111 4.456-.31 1.347-.189 2.294-1.357 2.294-2.775V14.5c0-.182-.018-.36-.05-.535a21.5 21.5 0 0 1-1.594.596 23.432 23.432 0 0 1-14.312 0Z" />
    </svg>
  ),
  car: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path d="M6.5 3A1.5 1.5 0 0 0 5 4.5v.274A2 2 0 0 0 3.275 6.5H2.25a1 1 0 0 0 0 2h.326a5.03 5.03 0 0 0-.076.75v.75H2a1 1 0 0 0 0 2h.5v.25A2.75 2.75 0 0 0 5.25 15h9.5A2.75 2.75 0 0 0 17.5 12.25V12H18a1 1 0 0 0 0-2h-.5V9.25a5.03 5.03 0 0 0-.076-.75h.326a1 1 0 0 0 0-2h-1.025A2 2 0 0 0 15 4.774V4.5A1.5 1.5 0 0 0 13.5 3h-7ZM6 5h8v.25a.75.75 0 0 1-.75.75h-6.5A.75.75 0 0 1 6 5.25V5Zm-1.5 5.5a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm9 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" />
    </svg>
  ),
  chevronDown: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
      <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M9.661 2.237a.531.531 0 0 1 .678 0 11.947 11.947 0 0 0 7.078 2.749.5.5 0 0 1 .479.425c.069.52.104 1.05.104 1.589 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 0 1-.332 0C5.26 16.563 2 12.162 2 7a11.8 11.8 0 0 1 .104-1.589.5.5 0 0 1 .48-.425 11.947 11.947 0 0 0 7.077-2.749Z" clipRule="evenodd" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" />
    </svg>
  ),
  checkCircle: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-8 w-8">
      <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clipRule="evenodd" />
    </svg>
  ),
}

/* ─── Types ────────────────────────────────────────────────────────── */
interface PreviousAddress {
  streetAddress: string; city: string; state: string
  zipCode: string; yearsAtAddress: string; monthsAtAddress: string
}
interface PreviousEmployment {
  employerName: string; titlePosition: string; employerPhone: string
  monthlyGrossIncome: string; yearsAtJob: string; monthsAtJob: string
}
interface TradeIn {
  year: string; make: string; model: string
  mileage: string; vin: string; condition: string
}
interface FormState {
  firstName: string; lastName: string; email: string
  cellPhone: string; homePhone: string; dateOfBirth: string; ssn: string
  driversLicenseNumber: string; driversLicenseState: string
  driversLicenseIssueDate: string; driversLicenseExpiryDate: string
  streetAddress: string; city: string; state: string; zipCode: string
  housingType: string; monthlyRentMortgage: string
  yearsAtAddress: string; monthsAtAddress: string
  previousAddresses: PreviousAddress[]
  employerName: string; titlePosition: string; employerPhone: string
  monthlyGrossIncome: string; yearsAtJob: string; monthsAtJob: string
  previousEmployments: PreviousEmployment[]
  stockNumber: string; vehicleId: string; vehicleYear: string; make: string; model: string
  vehiclePrice: string; downPayment: string; exteriorColor: string; interiorColor: string
  tradeIns: TradeIn[]
  marketingTexts: boolean; nonMarketingTexts: boolean
}

const emptyForm = (): FormState => ({
  firstName: '', lastName: '', email: '', cellPhone: '', homePhone: '',
  dateOfBirth: '', ssn: '', driversLicenseNumber: '', driversLicenseState: '',
  driversLicenseIssueDate: '', driversLicenseExpiryDate: '',
  streetAddress: '', city: '', state: '', zipCode: '',
  housingType: '', monthlyRentMortgage: '', yearsAtAddress: '', monthsAtAddress: '',
  previousAddresses: [],
  employerName: '', titlePosition: '', employerPhone: '',
  monthlyGrossIncome: '', yearsAtJob: '', monthsAtJob: '',
  previousEmployments: [],
  stockNumber: '', vehicleId: '', vehicleYear: '', make: '', model: '',
  vehiclePrice: '', downPayment: '', exteriorColor: '', interiorColor: '',
  tradeIns: [],
  marketingTexts: false, nonMarketingTexts: false,
})

/* ─── Base styles ──────────────────────────────────────────────────── */
const inputCls =
  'block h-11 w-full rounded-lg border border-slate-200 bg-white px-4 text-[15px] text-slate-800 ' +
  'placeholder:text-slate-400 shadow-sm transition duration-150 ' +
  'hover:border-blue-300 ' +
  'focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10'

/* ─── Field components ─────────────────────────────────────────────── */
function Field({
  label, required, hint, children,
}: {
  label: string; required?: boolean; hint?: string; children: React.ReactNode
}) {
  const id = useId()
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="mb-1.5 text-[13px] font-semibold text-slate-600">
        {label}
        {required && <span className="ml-1 text-blue-500" aria-hidden>*</span>}
      </label>
      {/* inject id into the child input/select */}
      <div id={id}>{children}</div>
      {hint && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

function Input({
  label, name, value, onChange, type = 'text', required = false,
  placeholder, hint, colSpan,
}: {
  label: string; name: string; value: string; onChange: (v: string) => void
  type?: string; required?: boolean; placeholder?: string; hint?: string
  colSpan?: 'full'
}) {
  return (
    <div className={colSpan === 'full' ? 'sm:col-span-2' : ''}>
      <Field label={label} required={required} hint={hint}>
        <input
          type={type}
          name={name}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className={inputCls}
        />
      </Field>
    </div>
  )
}

function Select({
  label, name, value, onChange, options, required = false, hint,
}: {
  label: string; name: string; value: string; onChange: (v: string) => void
  options: string[]; required?: boolean; hint?: string
}) {
  return (
    <Field label={label} required={required} hint={hint}>
      <div className="relative">
        <select
          name={name}
          value={value}
          onChange={e => onChange(e.target.value)}
          required={required}
          className={`${inputCls} cursor-pointer appearance-none pr-10`}
        >
          <option value="">Select…</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-400">
          {icons.chevronDown}
        </span>
      </div>
    </Field>
  )
}

function TimeAtPlace({
  label = 'Time at This Location',
  yearsValue, monthsValue, onYearsChange, onMonthsChange,
}: {
  label?: string
  yearsValue: string; monthsValue: string
  onYearsChange: (v: string) => void; onMonthsChange: (v: string) => void
}) {
  return (
    <div className="sm:col-span-2">
      <Field label={label}>
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <select
              value={yearsValue}
              onChange={e => onYearsChange(e.target.value)}
              className={`${inputCls} cursor-pointer appearance-none pr-9`}
            >
              <option value="">Years</option>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={String(i)}>{i === 1 ? '1 year' : `${i} years`}</option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-400">{icons.chevronDown}</span>
          </div>
          <div className="relative">
            <select
              value={monthsValue}
              onChange={e => onMonthsChange(e.target.value)}
              className={`${inputCls} cursor-pointer appearance-none pr-9`}
            >
              <option value="">Months</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={String(i)}>{i === 1 ? '1 month' : `${i} months`}</option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-400">{icons.chevronDown}</span>
          </div>
        </div>
      </Field>
    </div>
  )
}

/* ─── Layout primitives ────────────────────────────────────────────── */
function SectionCard({
  step, icon, title, subtitle, children,
}: {
  step: number; icon: React.ReactNode; title: string; subtitle?: string; children: React.ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Colored header strip */}
      <div className="flex items-center gap-4 bg-gradient-to-r from-blue-900 to-blue-800 px-6 py-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
          <span className="text-white">{icon}</span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-blue-200">
              Step {step}
            </span>
          </div>
          <h2 className="mt-0.5 text-[15px] font-bold text-white">{title}</h2>
          {subtitle && <p className="text-xs text-blue-300 mt-0.5">{subtitle}</p>}
        </div>
      </div>

      {/* Body */}
      <div className="p-6 sm:p-7">{children}</div>
    </div>
  )
}

function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">{children}</div>
}

function Divider({ label }: { label: string }) {
  return (
    <div className="my-6 flex items-center gap-3">
      <div className="h-px flex-1 bg-slate-100" />
      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
        {label}
      </span>
      <div className="h-px flex-1 bg-slate-100" />
    </div>
  )
}

const icons_trash = (
  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
    <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z" clipRule="evenodd" />
  </svg>
)

function NestedCard({ title, onRemove, children }: { title: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-blue-100 bg-blue-50/40">
      <div className="flex items-center justify-between border-b border-blue-100 px-5 py-3">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600">{title}</p>
        <button
          type="button"
          onClick={onRemove}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-semibold text-red-400 transition hover:bg-red-50 hover:text-red-600"
          aria-label={`Remove ${title}`}
        >
          {icons_trash}
          Remove
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function AddSecondaryButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-5 flex items-center gap-2.5 rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-[13px] font-semibold text-blue-700 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50 hover:shadow-md active:scale-[0.98]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100">
        {icons.plus}
      </span>
      {label}
    </button>
  )
}

/* ─── Checkbox ─────────────────────────────────────────────────────── */
function Checkbox({
  checked, onChange, label,
}: {
  checked: boolean; onChange: (v: boolean) => void; label: string
}) {
  return (
    <label className="group flex cursor-pointer items-start gap-3.5 rounded-lg p-1 -mx-1 transition hover:bg-blue-50/60">
      <div
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-all duration-150 ${
          checked
            ? 'border-blue-700 bg-blue-700 shadow-sm shadow-blue-500/30'
            : 'border-slate-300 bg-white group-hover:border-blue-400'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
          className="sr-only"
        />
        {checked && (
          <svg viewBox="0 0 12 12" fill="none" stroke="white" strokeWidth={2.5} className="h-3 w-3">
            <path strokeLinecap="round" strokeLinejoin="round" d="m1.5 6 3 3 6-6" />
          </svg>
        )}
      </div>
      <span className="text-[14px] leading-relaxed text-slate-600 group-hover:text-slate-800">
        {label}
      </span>
    </label>
  )
}

/* ─── Form sections ────────────────────────────────────────────────── */
function PersonalSection({ data, set }: {
  data: FormState; set: (k: keyof FormState, v: string) => void
}) {
  return (
    <SectionCard
      step={1}
      icon={icons.user}
      title="Personal Information"
      subtitle="Your basic contact and identification details"
    >
      <FieldGrid>
        <Input label="First Name" name="firstName" value={data.firstName} onChange={v => set('firstName', v)} required placeholder="John" />
        <Input label="Last Name" name="lastName" value={data.lastName} onChange={v => set('lastName', v)} required placeholder="Smith" />
      </FieldGrid>

      <Divider label="Contact" />

      <FieldGrid>
        <Input label="Email Address" name="email" value={data.email} onChange={v => set('email', v)} type="email" required placeholder="john@example.com" colSpan="full" />
        <Input label="Cell Phone" name="cellPhone" value={data.cellPhone} onChange={v => set('cellPhone', v)} type="tel" required placeholder="(000) 000-0000" />
        <Input label="Home Phone" name="homePhone" value={data.homePhone} onChange={v => set('homePhone', v)} type="tel" placeholder="(000) 000-0000" hint="Optional" />
      </FieldGrid>

      <Divider label="Identity" />

      <FieldGrid>
        <Input label="Date of Birth" name="dateOfBirth" value={data.dateOfBirth} onChange={v => set('dateOfBirth', v)} type="date" />
        <Input label="Social Security Number" name="ssn" value={data.ssn} onChange={v => set('ssn', v)} type="password" placeholder="XXX-XX-XXXX" hint="Encrypted & secure" />
      </FieldGrid>

      <Divider label="Driver's License" />

      <FieldGrid>
        <Input label="License Number" name="driversLicenseNumber" value={data.driversLicenseNumber} onChange={v => set('driversLicenseNumber', v)} />
        <Select label="Issuing State" name="driversLicenseState" value={data.driversLicenseState} onChange={v => set('driversLicenseState', v)} options={US_STATES} />
        <Input label="Issue Date" name="driversLicenseIssueDate" value={data.driversLicenseIssueDate} onChange={v => set('driversLicenseIssueDate', v)} type="date" />
        <Input label="Expiry Date" name="driversLicenseExpiryDate" value={data.driversLicenseExpiryDate} onChange={v => set('driversLicenseExpiryDate', v)} type="date" />
      </FieldGrid>
    </SectionCard>
  )
}

function ResidentialSection({ data, set, setData }: {
  data: FormState
  set: (k: keyof FormState, v: string) => void
  setData: (u: (p: FormState) => FormState) => void
}) {
  const addAddress = () =>
    setData(p => ({
      ...p,
      previousAddresses: [
        ...p.previousAddresses,
        { streetAddress: '', city: '', state: '', zipCode: '', yearsAtAddress: '', monthsAtAddress: '' },
      ],
    }))

  const removeAddress = (i: number) =>
    setData(p => ({ ...p, previousAddresses: p.previousAddresses.filter((_, idx) => idx !== i) }))

  const updateAddr = (i: number, field: keyof PreviousAddress, v: string) =>
    setData(p => {
      const a = [...p.previousAddresses]
      a[i] = { ...a[i], [field]: v }
      return { ...p, previousAddresses: a }
    })

  return (
    <SectionCard
      step={2}
      icon={icons.home}
      title="Residential Information"
      subtitle="Your current and previous living arrangements"
    >
      <FieldGrid>
        <Input label="Street Address" name="streetAddress" value={data.streetAddress} onChange={v => set('streetAddress', v)} required placeholder="123 Main St" colSpan="full" />
        <Input label="City" name="city" value={data.city} onChange={v => set('city', v)} required placeholder="Sacramento" />
        <Select label="State" name="state" value={data.state} onChange={v => set('state', v)} options={US_STATES} required />
        <Input label="Zip Code" name="zipCode" value={data.zipCode} onChange={v => set('zipCode', v)} required placeholder="95814" />
        <Select label="Housing Type" name="housingType" value={data.housingType} onChange={v => set('housingType', v)} options={HOUSING_TYPES} />
        <Input label="Monthly Rent / Mortgage" name="monthlyRentMortgage" value={data.monthlyRentMortgage} onChange={v => set('monthlyRentMortgage', v)} placeholder="$0.00" />
        <TimeAtPlace
          label="Time at Current Address"
          yearsValue={data.yearsAtAddress}
          monthsValue={data.monthsAtAddress}
          onYearsChange={v => set('yearsAtAddress', v)}
          onMonthsChange={v => set('monthsAtAddress', v)}
        />
      </FieldGrid>

      {data.previousAddresses.map((addr, i) => (
        <NestedCard key={i} title={`Previous Address ${i + 1}`} onRemove={() => removeAddress(i)}>
          <FieldGrid>
            <Input label="Street Address" name={`pa-street-${i}`} value={addr.streetAddress} onChange={v => updateAddr(i, 'streetAddress', v)} colSpan="full" />
            <Input label="City" name={`pa-city-${i}`} value={addr.city} onChange={v => updateAddr(i, 'city', v)} />
            <Select label="State" name={`pa-state-${i}`} value={addr.state} onChange={v => updateAddr(i, 'state', v)} options={US_STATES} />
            <Input label="Zip Code" name={`pa-zip-${i}`} value={addr.zipCode} onChange={v => updateAddr(i, 'zipCode', v)} />
            <TimeAtPlace
              label="Time at This Address"
              yearsValue={addr.yearsAtAddress}
              monthsValue={addr.monthsAtAddress}
              onYearsChange={v => updateAddr(i, 'yearsAtAddress', v)}
              onMonthsChange={v => updateAddr(i, 'monthsAtAddress', v)}
            />
          </FieldGrid>
        </NestedCard>
      ))}

      <AddSecondaryButton onClick={addAddress} label="Add Previous Address" />
    </SectionCard>
  )
}

function EmploymentSection({ data, set, setData }: {
  data: FormState
  set: (k: keyof FormState, v: string) => void
  setData: (u: (p: FormState) => FormState) => void
}) {
  const addEmployment = () =>
    setData(p => ({
      ...p,
      previousEmployments: [
        ...p.previousEmployments,
        { employerName: '', titlePosition: '', employerPhone: '', monthlyGrossIncome: '', yearsAtJob: '', monthsAtJob: '' },
      ],
    }))

  const removeEmployment = (i: number) =>
    setData(p => ({ ...p, previousEmployments: p.previousEmployments.filter((_, idx) => idx !== i) }))

  const updateEmp = (i: number, field: keyof PreviousEmployment, v: string) =>
    setData(p => {
      const e = [...p.previousEmployments]
      e[i] = { ...e[i], [field]: v }
      return { ...p, previousEmployments: e }
    })

  return (
    <SectionCard
      step={3}
      icon={icons.briefcase}
      title="Employment Information"
      subtitle="Your current employer and income details"
    >
      <FieldGrid>
        <Input label="Employer Name" name="employerName" value={data.employerName} onChange={v => set('employerName', v)} placeholder="Acme Corporation" />
        <Input label="Title / Position" name="titlePosition" value={data.titlePosition} onChange={v => set('titlePosition', v)} placeholder="Sales Manager" />
        <Input label="Employer Phone" name="employerPhone" value={data.employerPhone} onChange={v => set('employerPhone', v)} type="tel" placeholder="(000) 000-0000" />
        <Input label="Monthly Gross Income" name="monthlyGrossIncome" value={data.monthlyGrossIncome} onChange={v => set('monthlyGrossIncome', v)} placeholder="$0.00" hint="Before taxes" />
        <TimeAtPlace
          label="Time at Current Job"
          yearsValue={data.yearsAtJob}
          monthsValue={data.monthsAtJob}
          onYearsChange={v => set('yearsAtJob', v)}
          onMonthsChange={v => set('monthsAtJob', v)}
        />
      </FieldGrid>

      {data.previousEmployments.map((emp, i) => (
        <NestedCard key={i} title={`Previous Employment ${i + 1}`} onRemove={() => removeEmployment(i)}>
          <FieldGrid>
            <Input label="Employer Name" name={`pe-name-${i}`} value={emp.employerName} onChange={v => updateEmp(i, 'employerName', v)} />
            <Input label="Title / Position" name={`pe-title-${i}`} value={emp.titlePosition} onChange={v => updateEmp(i, 'titlePosition', v)} />
            <Input label="Employer Phone" name={`pe-phone-${i}`} value={emp.employerPhone} onChange={v => updateEmp(i, 'employerPhone', v)} type="tel" />
            <Input label="Monthly Gross Income" name={`pe-income-${i}`} value={emp.monthlyGrossIncome} onChange={v => updateEmp(i, 'monthlyGrossIncome', v)} />
            <TimeAtPlace
              label="Time at This Job"
              yearsValue={emp.yearsAtJob}
              monthsValue={emp.monthsAtJob}
              onYearsChange={v => updateEmp(i, 'yearsAtJob', v)}
              onMonthsChange={v => updateEmp(i, 'monthsAtJob', v)}
            />
          </FieldGrid>
        </NestedCard>
      ))}

      <AddSecondaryButton onClick={addEmployment} label="Add Previous Employment" />
    </SectionCard>
  )
}

function VehicleSection({ data, set, setData }: {
  data: FormState
  set: (k: keyof FormState, v: string) => void
  setData: (u: (p: FormState) => FormState) => void
}) {
  const addTradeIn = () =>
    setData(p => ({
      ...p,
      tradeIns: [...p.tradeIns, { year: '', make: '', model: '', mileage: '', vin: '', condition: '' }],
    }))

  const removeTradeIn = (i: number) =>
    setData(p => ({ ...p, tradeIns: p.tradeIns.filter((_, idx) => idx !== i) }))

  const updateTrade = (i: number, field: keyof TradeIn, v: string) =>
    setData(p => {
      const t = [...p.tradeIns]
      t[i] = { ...t[i], [field]: v }
      return { ...p, tradeIns: t }
    })

  return (
    <SectionCard
      step={4}
      icon={icons.car}
      title="Interested Vehicle"
      subtitle="Tell us about the vehicle you'd like to finance"
    >
      <FieldGrid>
        <Input label="Stock Number" name="stockNumber" value={data.stockNumber} onChange={v => set('stockNumber', v)} hint="Found on the vehicle sticker" />
        <Input label="Vehicle ID" name="vehicleId" value={data.vehicleId} onChange={v => set('vehicleId', v)} hint="VIN or dealer vehicle identifier" />
        <Input label="Year" name="vehicleYear" value={data.vehicleYear} onChange={v => set('vehicleYear', v)} placeholder="2024" />
        <Input label="Make" name="make" value={data.make} onChange={v => set('make', v)} placeholder="Toyota" />
        <Input label="Model" name="model" value={data.model} onChange={v => set('model', v)} placeholder="Camry" />
      </FieldGrid>

      <Divider label="Pricing" />

      <FieldGrid>
        <Input label="Vehicle Price" name="vehiclePrice" value={data.vehiclePrice} onChange={v => set('vehiclePrice', v)} placeholder="$0.00" />
        <Input label="Down Payment" name="downPayment" value={data.downPayment} onChange={v => set('downPayment', v)} placeholder="$0.00" />
      </FieldGrid>

      <Divider label="Appearance" />

      <FieldGrid>
        <Input label="Exterior Color" name="exteriorColor" value={data.exteriorColor} onChange={v => set('exteriorColor', v)} placeholder="e.g. Pearl White" />
        <Input label="Interior Color" name="interiorColor" value={data.interiorColor} onChange={v => set('interiorColor', v)} placeholder="e.g. Black" />
      </FieldGrid>

      {data.tradeIns.map((trade, i) => (
        <NestedCard key={i} title={`Trade-In Vehicle ${i + 1}`} onRemove={() => removeTradeIn(i)}>
          <FieldGrid>
            <Input label="Year" name={`ti-year-${i}`} value={trade.year} onChange={v => updateTrade(i, 'year', v)} />
            <Input label="Make" name={`ti-make-${i}`} value={trade.make} onChange={v => updateTrade(i, 'make', v)} />
            <Input label="Model" name={`ti-model-${i}`} value={trade.model} onChange={v => updateTrade(i, 'model', v)} />
            <Input label="Mileage" name={`ti-miles-${i}`} value={trade.mileage} onChange={v => updateTrade(i, 'mileage', v)} placeholder="e.g. 45,000" />
            <Input label="VIN (optional)" name={`ti-vin-${i}`} value={trade.vin} onChange={v => updateTrade(i, 'vin', v)} />
            <Select label="Condition" name={`ti-cond-${i}`} value={trade.condition} onChange={v => updateTrade(i, 'condition', v)} options={VEHICLE_CONDITIONS} />
          </FieldGrid>
        </NestedCard>
      ))}

      <AddSecondaryButton onClick={addTradeIn} label="Add Trade-In Vehicle" />
    </SectionCard>
  )
}

/* ─── Root ─────────────────────────────────────────────────────────── */
export default function ApplyForm() {
  const [activeTab, setActiveTab] = useState<'buyer' | 'co-buyer'>('buyer')
  const [buyerData, setBuyerData] = useState<FormState>(emptyForm())
  const [coBuyerData, setCoBuyerData] = useState<FormState>(emptyForm())
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const data = activeTab === 'buyer' ? buyerData : coBuyerData
  const setData = activeTab === 'buyer' ? setBuyerData : setCoBuyerData

  const set = (key: keyof FormState, value: string) =>
    setData(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError(null)

    const result = await submitApplication({ buyer: buyerData, coBuyer: coBuyerData })

    setSubmitting(false)
    if (result.success) {
      setSubmitted(true)
    } else {
      setSubmitError(result.error ?? 'Something went wrong. Please try again.')
    }
  }

  /* ── Success ── */
  if (submitted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-950 to-blue-900 px-6 text-center">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center text-blue-400">{icons.checkCircle}</div>
          <h2 className="text-2xl font-bold text-white">Application Received!</h2>
          <p className="mt-3 text-sm leading-relaxed text-blue-300">
            Thank you for applying. One of our finance specialists will review your information and reach out to you shortly.
          </p>
          <button
            onClick={() => { setSubmitted(false); setBuyerData(emptyForm()); setCoBuyerData(emptyForm()) }}
            className="mt-8 inline-block rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-blue-900 shadow-xl transition hover:bg-blue-50 active:scale-[0.98]"
          >
            Start a New Application
          </button>
        </div>
      </div>
    )
  }

  /* ── Form ── */
  return (
    <div className="min-h-screen bg-[#f3f6fb]">

      {/* ── Hero header ── */}
      <header className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-blue-800 pb-10 pt-12">
        {/* Decorative circles */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-blue-700/30" />
        <div className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rounded-full border border-blue-600/20" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-56 w-56 rounded-full border border-blue-700/20" />

        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-800/60 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-blue-300">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
            Secure Online Application
          </div>
          <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-[2.5rem]">
            Apply for Auto Financing
          </h1>
          <p className="mt-2.5 text-[15px] text-blue-300">
            Check your options in minutes — no impact to your credit score
          </p>

          {/* Trust badges */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            {[
              { icon: icons.shield, text: 'Secure & Encrypted' },
              { icon: icons.lock, text: 'No Hard Inquiry' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-blue-200">
                <span className="text-blue-300">{icon}</span>
                {text}
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6">

        {/* Required note */}
        <p className="mb-5 text-right text-[12px] text-slate-400">
          Fields marked <span className="font-bold text-blue-500">*</span> are required
        </p>

        {/* ── Buyer / Co-Buyer tabs ── */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex">
            {(['buyer', 'co-buyer'] as const).map((tab, i) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`relative flex flex-1 flex-col items-center gap-1 py-4 text-sm font-bold transition-all duration-200 ${
                  i === 0 ? 'border-r border-slate-100' : ''
                } ${
                  activeTab === tab
                    ? 'bg-blue-900 text-white'
                    : 'text-slate-400 hover:bg-slate-50 hover:text-blue-700'
                }`}
              >
                <span className={`text-[11px] uppercase tracking-widest ${activeTab === tab ? 'text-blue-300' : 'text-slate-400'}`}>
                  {i === 0 ? 'Primary' : 'Secondary'}
                </span>
                <span className="text-[15px]">{tab === 'buyer' ? 'Buyer' : 'Co-Buyer'}</span>
                {activeTab === tab && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-blue-400" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Form sections ── */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <PersonalSection data={data} set={set} />
          <ResidentialSection data={data} set={set} setData={setData} />
          <EmploymentSection data={data} set={set} setData={setData} />
          <VehicleSection data={data} set={set} setData={setData} />

          {/* ── Consent & Legal ── */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50 px-6 py-4">
              <p className="text-[13px] font-bold text-slate-700">Communication Preferences</p>
              <p className="mt-0.5 text-[12px] text-slate-400">Choose how you'd like to hear from us</p>
            </div>
            <div className="px-6 py-5">
              <div className="flex flex-col gap-3">
                <Checkbox
                  checked={data.marketingTexts}
                  onChange={v => setData(prev => ({ ...prev, marketingTexts: v }))}
                  label="I want to receive marketing text messages on the phone number provided."
                />
                <Checkbox
                  checked={data.nonMarketingTexts}
                  onChange={v => setData(prev => ({ ...prev, nonMarketingTexts: v }))}
                  label="I want to receive non-marketing messages, including updates and news, on the phone number provided."
                />
              </div>

              <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-[12px] leading-relaxed text-slate-500">
                <p>
                  By checking the boxes above, I consent to receive marketing and/or non-marketing text messages from Capital
                  City Used Auto Sales at the phone number provided. Message frequency may vary. Message and data rates may
                  apply. Reply <strong className="text-slate-700">HELP</strong> for help or{' '}
                  <strong className="text-slate-700">STOP</strong> to opt-out.
                </p>
                <p className="mt-3">
                  By submitting this request, I certify that the information provided is true and correct to the best of my
                  knowledge. I understand that a finance specialist will contact me to discuss financing options. Submission
                  of this form does not constitute a credit application and will not affect your credit score.
                </p>
              </div>
            </div>
          </div>

          {/* ── Error banner ── */}
          {submitError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              <strong className="font-semibold">Submission failed: </strong>{submitError}
            </div>
          )}

          {/* ── Submit button ── */}
          <div className="pt-2 pb-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-br from-blue-800 to-blue-900 py-4 text-[15px] font-bold uppercase tracking-widest text-white shadow-lg shadow-blue-900/25 transition-all duration-200 hover:from-blue-700 hover:to-blue-800 hover:shadow-xl hover:shadow-blue-900/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-white/20 border-t-white" />
                  Submitting Application…
                </>
              ) : (
                <>
                  Submit Application
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 opacity-70">
                    <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
                  </svg>
                </>
              )}
            </button>
          </div>

          {/* ── Footer trust row ── */}
          <div className="flex flex-wrap items-center justify-center gap-5 pt-1 pb-4">
            {[
              { icon: icons.shield, text: 'SSL Encrypted' },
              { icon: icons.lock, text: 'Privacy Protected' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-1.5 text-[12px] font-medium text-slate-400">
                <span className="text-slate-300">{icon}</span>
                {text}
              </div>
            ))}
          </div>
        </form>
      </div>
    </div>
  )
}
