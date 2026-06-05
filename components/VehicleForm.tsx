'use client'

import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { SubmitButton } from '@/components/SubmitButton'

const CONDITIONS    = ['used', 'new', 'certified', 'unknown']
const FUEL_TYPES    = ['Gasoline', 'Diesel', 'Electric', 'Hybrid', 'Plug-in Hybrid', 'Other']
const TRANSMISSIONS = ['Automatic', 'Manual', 'CVT', 'Other']
const DRIVETRAINS   = ['FWD', 'RWD', 'AWD', '4WD']

export interface VehicleFormDefaults {
  // vehicle
  vin?: string; stock_number?: string; year?: string; make?: string; model?: string; trim?: string
  body_style?: string; condition?: string; exterior_color?: string; interior_color?: string
  engine?: string; transmission?: string; drivetrain?: string; fuel_type?: string
  city_mpg?: string; highway_mpg?: string; description?: string
  // listing
  price?: string; mileage?: string; listing_status?: string; detail_url?: string
  // images [{url, is_primary, id?}]
  images?: { url: string; is_primary: boolean; id?: string }[]
  // ids for edit mode
  vehicleId?: string; listingId?: string
}

interface ImageEntry { url: string; is_primary: boolean; id?: string; preview?: string }

export function VehicleForm({ defaults = {}, mode = 'add' }: { defaults?: VehicleFormDefaults; mode?: 'add' | 'edit' }) {
  const router = useRouter()
  const supabase = createClient()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [vForm, setVForm] = useState({
    vin:            defaults.vin            ?? '',
    stock_number:   defaults.stock_number   ?? '',
    year:           defaults.year           ?? '',
    make:           defaults.make           ?? '',
    model:          defaults.model          ?? '',
    trim:           defaults.trim           ?? '',
    body_style:     defaults.body_style     ?? '',
    condition:      defaults.condition      ?? 'used',
    exterior_color: defaults.exterior_color ?? '',
    interior_color: defaults.interior_color ?? '',
    engine:         defaults.engine         ?? '',
    transmission:   defaults.transmission   ?? 'Automatic',
    drivetrain:     defaults.drivetrain     ?? 'FWD',
    fuel_type:      defaults.fuel_type      ?? 'Gasoline',
    city_mpg:       defaults.city_mpg       ?? '',
    highway_mpg:    defaults.highway_mpg    ?? '',
    description:    defaults.description    ?? '',
  })

  const [lForm, setLForm] = useState({
    price:          defaults.price          ?? '',
    mileage:        defaults.mileage        ?? '',
    listing_status: defaults.listing_status ?? 'active',
    detail_url:     defaults.detail_url     ?? '',
  })

  const [images, setImages] = useState<ImageEntry[]>(
    defaults.images?.filter(i => i.url).map(i => ({ ...i })) ?? []
  )
  const [urlInput, setUrlInput] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const urlInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function sv(f: string, v: string) { setVForm(p => ({ ...p, [f]: v })) }
  function sl(f: string, v: string) { setLForm(p => ({ ...p, [f]: v })) }

  function addImageUrl() {
    const url = urlInput.trim()
    if (!url) return
    setImages(prev => {
      const preview = url
      return [...prev, { url, is_primary: prev.length === 0, preview }]
    })
    setUrlInput('')
    urlInputRef.current?.focus()
  }

  async function uploadFiles(files: File[]) {
    const imageFiles = files.filter(f => f.type.startsWith('image/'))
    if (!imageFiles.length) return
    setUploading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setUploading(false); return }

    for (const file of imageFiles) {
      const ext = file.name.split('.').pop()
      const path = `inventory/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { data, error } = await supabase.storage
        .from('vehicle-images')
        .upload(path, file, { upsert: false })

      if (!error && data) {
        const { data: urlData } = supabase.storage.from('vehicle-images').getPublicUrl(path)
        const publicUrl = urlData.publicUrl
        setImages(prev => [...prev, { url: publicUrl, is_primary: prev.length === 0, preview: publicUrl }])
      } else {
        // fallback: use object URL for preview (won't persist to storage, URL input required)
        const objectUrl = URL.createObjectURL(file)
        setImages(prev => [...prev, { url: objectUrl, is_primary: prev.length === 0, preview: objectUrl }])
      }
    }
    setUploading(false)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragActive(false)
    const files = Array.from(e.dataTransfer.files)
    uploadFiles(files)
  }

  function removeImage(idx: number) {
    setImages(prev => {
      const next = prev.filter((_, i) => i !== idx)
      // if we removed the primary, make first one primary
      if (prev[idx].is_primary && next.length > 0) next[0].is_primary = true
      return next
    })
  }

  function setPrimary(idx: number) {
    setImages(prev => prev.map((img, i) => ({ ...img, is_primary: i === idx })))
  }

  function moveImage(idx: number, dir: -1 | 1) {
    setImages(prev => {
      const next = [...prev]
      const swap = idx + dir
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]]
      return next
    })
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const { data: profile } = await supabase.from('profiles').select('dealership').eq('id', user.id).single()

    const vehiclePayload = {
      vin:            vForm.vin            || null,
      stock_number:   vForm.stock_number   || null,
      year:           vForm.year           ? parseInt(vForm.year)           : null,
      make:           vForm.make           || null,
      model:          vForm.model          || null,
      trim:           vForm.trim           || null,
      body_style:     vForm.body_style     || null,
      condition:      vForm.condition,
      exterior_color: vForm.exterior_color || null,
      interior_color: vForm.interior_color || null,
      engine:         vForm.engine         || null,
      transmission:   vForm.transmission   || null,
      drivetrain:     vForm.drivetrain     || null,
      fuel_type:      vForm.fuel_type      || null,
      city_mpg:       vForm.city_mpg       ? parseInt(vForm.city_mpg)       : null,
      highway_mpg:    vForm.highway_mpg    ? parseInt(vForm.highway_mpg)    : null,
      description:    vForm.description    || null,
      updated_at:     new Date().toISOString(),
    }

    let vehicleId = defaults.vehicleId
    let listingId = defaults.listingId

    if (mode === 'edit' && vehicleId && listingId) {
      // Update existing
      const { error: ve } = await supabase.from('vehicles').update(vehiclePayload).eq('id', vehicleId)
      if (ve) { setError(ve.message); setSaving(false); return }

      const { error: le } = await supabase.from('vehicle_listings').update({
        price:          lForm.price   ? parseFloat(lForm.price)  : null,
        mileage:        lForm.mileage ? parseInt(lForm.mileage)   : null,
        listing_status: lForm.listing_status,
        detail_url:     lForm.detail_url || `manual:${vehicleId}`,
        updated_at:     new Date().toISOString(),
      }).eq('id', listingId)
      if (le) { setError(le.message); setSaving(false); return }

      // Replace all images: delete existing, insert new
      await supabase.from('vehicle_images').delete().eq('vehicle_id', vehicleId)

    } else {
      // Insert new vehicle
      const { data: vehicle, error: ve } = await supabase.from('vehicles').insert(vehiclePayload).select('id').single()
      if (ve || !vehicle) { setError(ve?.message ?? 'Failed to save vehicle.'); setSaving(false); return }
      vehicleId = vehicle.id

      const { data: manualSource } = await supabase.from('sources').select('id').eq('slug', 'manual').maybeSingle()
      const sourceId = manualSource?.id ?? 14

      const { data: listing, error: le } = await supabase.from('vehicle_listings').insert({
        vehicle_id:     vehicleId,
        source_id:      sourceId,
        dealer_id:      profile?.dealership,
        detail_url:     lForm.detail_url || `manual:${vehicleId}`,
        price:          lForm.price   ? parseFloat(lForm.price)  : null,
        mileage:        lForm.mileage ? parseInt(lForm.mileage)   : null,
        listing_status: lForm.listing_status,
      }).select('id').single()
      if (le || !listing) { setError(le?.message ?? 'Failed to save listing.'); setSaving(false); return }
      listingId = listing.id
    }

    // Insert images
    const validImages = images.filter(i => i.url.trim())
    if (validImages.length > 0) {
      await supabase.from('vehicle_images').insert(
        validImages.map((img, idx) => ({
          vehicle_id: vehicleId,
          listing_id: listingId,
          url: img.url.trim(),
          is_primary: img.is_primary,
          sort_order: idx,
        }))
      )
    }

    router.push('/admin/inventory')
    router.refresh()
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Vehicle Details */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-slate-900">Vehicle Details</h2>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="field-label">Year</label><input value={vForm.year} onChange={e => sv('year', e.target.value)} className="field-input" placeholder="2022" type="number" min="1900" max="2030" /></div>
          <div><label className="field-label">Condition</label>
            <select value={vForm.condition} onChange={e => sv('condition', e.target.value)} className="field-input">
              {CONDITIONS.map(c => <option key={c} value={c}>{c === 'certified' ? 'Certified Pre-Owned' : c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </div>
          <div><label className="field-label">Make <span className="text-red-500">*</span></label><input required value={vForm.make} onChange={e => sv('make', e.target.value)} className="field-input" placeholder="Honda" /></div>
          <div><label className="field-label">Model <span className="text-red-500">*</span></label><input required value={vForm.model} onChange={e => sv('model', e.target.value)} className="field-input" placeholder="Civic" /></div>
          <div><label className="field-label">Trim</label><input value={vForm.trim} onChange={e => sv('trim', e.target.value)} className="field-input" placeholder="Sport" /></div>
          <div><label className="field-label">Body Style</label><input value={vForm.body_style} onChange={e => sv('body_style', e.target.value)} className="field-input" placeholder="Sedan" /></div>
          <div><label className="field-label">Exterior Color</label><input value={vForm.exterior_color} onChange={e => sv('exterior_color', e.target.value)} className="field-input" placeholder="Sonic Gray Pearl" /></div>
          <div><label className="field-label">Interior Color</label><input value={vForm.interior_color} onChange={e => sv('interior_color', e.target.value)} className="field-input" placeholder="Black" /></div>
          <div><label className="field-label">Transmission</label>
            <select value={vForm.transmission} onChange={e => sv('transmission', e.target.value)} className="field-input">
              {TRANSMISSIONS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div><label className="field-label">Drivetrain</label>
            <select value={vForm.drivetrain} onChange={e => sv('drivetrain', e.target.value)} className="field-input">
              {DRIVETRAINS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div><label className="field-label">Fuel Type</label>
            <select value={vForm.fuel_type} onChange={e => sv('fuel_type', e.target.value)} className="field-input">
              {FUEL_TYPES.map(f => <option key={f}>{f}</option>)}
            </select>
          </div>
          <div><label className="field-label">Engine</label><input value={vForm.engine} onChange={e => sv('engine', e.target.value)} className="field-input" placeholder="2.0L 4-Cylinder" /></div>
          <div><label className="field-label">City MPG</label><input value={vForm.city_mpg} onChange={e => sv('city_mpg', e.target.value)} className="field-input" type="number" placeholder="28" /></div>
          <div><label className="field-label">Hwy MPG</label><input value={vForm.highway_mpg} onChange={e => sv('highway_mpg', e.target.value)} className="field-input" type="number" placeholder="36" /></div>
          <div><label className="field-label">VIN</label><input value={vForm.vin} onChange={e => sv('vin', e.target.value)} className="field-input" placeholder="1HGBH41JXMN109186" /></div>
          <div><label className="field-label">Stock #</label><input value={vForm.stock_number} onChange={e => sv('stock_number', e.target.value)} className="field-input" placeholder="STK001" /></div>
        </div>
        <div><label className="field-label">Description</label><textarea value={vForm.description} onChange={e => sv('description', e.target.value)} rows={3} className="field-input resize-none" placeholder="Vehicle description…" /></div>
      </section>

      {/* Listing Details */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-slate-900">Listing Details</h2>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="field-label">Price ($)</label><input value={lForm.price} onChange={e => sl('price', e.target.value)} className="field-input" type="number" placeholder="26900" /></div>
          <div><label className="field-label">Mileage</label><input value={lForm.mileage} onChange={e => sl('mileage', e.target.value)} className="field-input" type="number" placeholder="15200" /></div>
          <div><label className="field-label">Status</label>
            <select value={lForm.listing_status} onChange={e => sl('listing_status', e.target.value)} className="field-input">
              {['active', 'sold', 'removed'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
          <div><label className="field-label">Detail URL</label><input value={lForm.detail_url} onChange={e => sl('detail_url', e.target.value)} className="field-input" placeholder="https://…" type="url" /></div>
        </div>
      </section>

      {/* Photos */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Photos</h2>
          <span className="text-xs text-slate-400">{images.length} photo{images.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragActive(true) }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3 py-8 px-4
            ${dragActive
              ? 'border-blue-400 bg-blue-50 scale-[1.01]'
              : 'border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-blue-50/30'
            }`}
        >
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${dragActive ? 'cb-gradient shadow-lg' : 'bg-slate-100'}`}>
            {uploading ? (
              <svg className="animate-spin w-6 h-6 text-blue-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            ) : (
              <svg className={`w-6 h-6 transition-colors ${dragActive ? 'text-white' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            )}
          </div>
          <div className="text-center">
            <p className={`text-sm font-semibold ${dragActive ? 'text-blue-600' : 'text-slate-600'}`}>
              {dragActive ? 'Drop photos here!' : uploading ? 'Uploading…' : 'Drag & drop photos'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">or <span className="text-blue-500 underline">click to browse</span> · JPG, PNG, WEBP</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={e => { if (e.target.files) uploadFiles(Array.from(e.target.files)) }}
          />
        </div>

        {/* Image list */}
        {images.length > 0 && (
          <div className="space-y-2">
            {images.map((img, idx) => (
              <div key={idx} className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${img.is_primary ? 'border-blue-300 bg-blue-50/30' : 'border-slate-100 bg-slate-50'}`}>
                <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-200 flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.preview ?? img.url} alt="" className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-600 truncate">{img.url}</p>
                  {img.is_primary && <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">Primary</span>}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button type="button" onClick={() => moveImage(idx, -1)} disabled={idx === 0}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-30 cursor-pointer">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7"/></svg>
                  </button>
                  <button type="button" onClick={() => moveImage(idx, 1)} disabled={idx === images.length - 1}
                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 disabled:opacity-30 cursor-pointer">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7"/></svg>
                  </button>
                  {!img.is_primary && (
                    <button type="button" onClick={() => setPrimary(idx)}
                      className="text-[10px] font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-lg cursor-pointer">
                      Set Primary
                    </button>
                  )}
                  <button type="button" onClick={() => removeImage(idx)}
                    className="w-7 h-7 rounded-lg bg-white border border-red-200 flex items-center justify-center hover:bg-red-50 cursor-pointer">
                    <svg className="w-3.5 h-3.5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* URL input */}
        <div>
          <p className="text-xs font-medium text-slate-500 mb-2">Or add by URL</p>
          <div className="flex gap-2">
            <input
              ref={urlInputRef}
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addImageUrl() } }}
              className="flex-1 field-input"
              placeholder="https://example.com/photo.jpg"
            />
            <button type="button" onClick={addImageUrl} disabled={!urlInput.trim()}
              className="px-4 py-2.5 rounded-xl cb-gradient text-white text-sm font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:opacity-90 transition-all flex-shrink-0">
              Add
            </button>
          </div>
        </div>
      </section>

      {error && <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl">{error}</div>}

      <SubmitButton
        loading={saving}
        label={mode === 'edit' ? 'Save Changes' : 'Add to Inventory'}
        className="w-full py-3 rounded-xl cb-gradient text-white font-semibold shadow-lg shadow-blue-500/25 hover:opacity-95 transition-all disabled:opacity-60"
      />

      <style>{`.field-label{display:block;font-size:.875rem;font-weight:500;color:#475569;margin-bottom:.375rem}.field-input{width:100%;padding:.625rem .875rem;border-radius:.75rem;border:1px solid #E2E8F0;background:#F8FAFC;color:#0F172A;font-size:.875rem;outline:none;transition:all .15s}.field-input:focus{border-color:#2563EB;box-shadow:0 0 0 3px rgba(37,99,235,.15)}`}</style>
    </form>
  )
}
