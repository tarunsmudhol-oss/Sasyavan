'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const CROPS = ['Wheat', 'Rice', 'Cotton', 'Sugarcane', 'Maize', 'Pulses', 'Groundnut', 'Soybean', 'Vegetables', 'Fruits', 'Spices', 'Other']
const MODES = [
  { v: 'organic', l: 'Organic' },
  { v: 'natural', l: 'Natural' },
  { v: 'conventional', l: 'Conventional' },
  { v: 'mixed', l: 'Mixed' },
] as const
const GENDERS = [
  { v: 'male', l: 'Male' }, { v: 'female', l: 'Female' },
  { v: 'other', l: 'Other' }, { v: 'prefer_not', l: 'Prefer not to say' },
]
const DOC_TYPES = [
  { v: 'aadhaar', l: 'Aadhaar' }, { v: 'voter_id', l: 'Voter ID' },
  { v: 'ration', l: 'Ration Card' }, { v: 'other', l: 'Other' },
]

type UploadSlot = 'photo' | 'field' | 'govt'

export default function AddFarmerPage() {
  const supabase = createClient()

  const [form, setForm] = useState({
    full_name: '', phone: '', age: '', gender: '',
    village: '', district: '', state: '', address_line: '',
    land_size_acres: '', farming_mode: 'conventional',
    govt_doc_type: 'aadhaar', govt_doc_last4: '',
  })
  const [crops, setCrops] = useState<string[]>([])
  const [uploads, setUploads] = useState<Record<UploadSlot, string | null>>({ photo: null, field: null, govt: null })
  const [uploading, setUploading] = useState<UploadSlot | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ sv_code: string; full_name: string; phone: string } | null>(null)

  const upd = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })
  const toggleCrop = (c: string) => setCrops(crops.includes(c) ? crops.filter(x => x !== c) : [...crops, c])

  async function handleFile(slot: UploadSlot, file: File | null) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('File must be under 5 MB'); return }
    setUploading(slot); setError(null)
    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `${slot}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error: upErr } = await supabase.storage.from('farmer-docs').upload(path, file, { cacheControl: '3600' })
      if (upErr) throw upErr
      setUploads(u => ({ ...u, [slot]: path }))
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploading(null)
    }
  }

  function resetForm() {
    setForm({
      full_name: '', phone: '', age: '', gender: '',
      village: '', district: '', state: '', address_line: '',
      land_size_acres: '', farming_mode: 'conventional',
      govt_doc_type: 'aadhaar', govt_doc_last4: '',
    })
    setCrops([])
    setUploads({ photo: null, field: null, govt: null })
    setError(null)
    setSuccess(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null); setSubmitting(true)
    const phone = form.phone.startsWith('+91') ? form.phone : `+91${form.phone.replace(/\D/g, '')}`
    try {
      const res = await fetch('/api/mentor/add-farmer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          phone,
          age: form.age ? Number(form.age) : null,
          land_size_acres: form.land_size_acres ? Number(form.land_size_acres) : null,
          main_crops: crops,
          photo_url: uploads.photo,
          field_photo_url: uploads.field,
          govt_doc_url: uploads.govt,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed')
      setSuccess({ sv_code: data.sv_code, full_name: form.full_name, phone })
      setSubmitting(false)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Submit failed')
      setSubmitting(false)
    }
  }

  // ===== SUCCESS SCREEN =====
  if (success) {
    return (
      <div className="min-h-screen py-10 flex items-center">
        <div className="mx-auto w-full max-w-md px-4 sm:px-6">
          <div className="panel p-8 text-center">
            <div className="mx-auto h-16 w-16 rounded-full flex items-center justify-center"
              style={{ background: 'var(--color-leaf-soft)', color: 'var(--color-leaf)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <p className="mt-4 eyebrow" style={{ color: 'var(--color-leaf)' }}>Request sent</p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
              Waiting for Admin approval
            </h1>
            <p className="mt-3 text-sm text-[color:var(--color-ink-soft)]">
              <strong className="text-[color:var(--color-ink)]">{success.full_name}</strong> has been registered.
              Once Admin approves, the farmer can log in using{' '}
              <span className="font-mono text-xs">{success.phone}</span>.
            </p>

            <div className="mt-5 rounded-lg p-3" style={{ background: 'var(--color-bg-2)' }}>
              <p className="eyebrow">Farmer ID</p>
              <p className="mt-1 font-display text-xl font-bold">{success.sv_code}</p>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button onClick={resetForm} className="btn-big">Register another farmer</button>
              <Link href="/mentor" className="btn-3d-ghost text-center">Back to dashboard</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ===== FORM =====
  return (
    <div className="min-h-screen py-6 sm:py-10">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <Link href="/mentor" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← Dashboard</Link>
        <p className="mt-6 eyebrow" style={{ color: 'var(--color-leaf)' }}>Add a farmer</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">New farmer registration</h1>
        <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
          Fill the farmer&rsquo;s details, phone, and photos.
          The request goes to Admin for approval. Once approved, the farmer logs in with their phone + OTP.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <Section title="Personal details">
            <Grid>
              <Field label="Full name *">
                <input className="field" required value={form.full_name} onChange={upd('full_name')} />
              </Field>
              <Field label="Phone (used to log in) *">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[color:var(--color-ink-soft)]">+91</span>
                  <input className="field" required inputMode="numeric" maxLength={10} pattern="[0-9]{10}" value={form.phone.replace(/^\+91/, '')} onChange={upd('phone')} placeholder="9876543210" />
                </div>
              </Field>
              <Field label="Age">
                <input className="field" type="number" min={18} max={100} value={form.age} onChange={upd('age')} />
              </Field>
              <Field label="Gender">
                <select className="field" value={form.gender} onChange={upd('gender')}>
                  <option value="">Select…</option>
                  {GENDERS.map(g => <option key={g.v} value={g.v}>{g.l}</option>)}
                </select>
              </Field>
            </Grid>
          </Section>

          <Section title="Location">
            <Grid>
              <Field label="Village *"><input className="field" required value={form.village} onChange={upd('village')} /></Field>
              <Field label="District *"><input className="field" required value={form.district} onChange={upd('district')} /></Field>
              <Field label="State *"><input className="field" required value={form.state} onChange={upd('state')} /></Field>
              <Field label="Address line">
                <input className="field" value={form.address_line} onChange={upd('address_line')} placeholder="House / landmark (optional)" />
              </Field>
            </Grid>
          </Section>

          <Section title="Farm details">
            <Grid>
              <Field label="Land size (acres)">
                <input className="field" type="number" step="0.1" min={0} value={form.land_size_acres} onChange={upd('land_size_acres')} />
              </Field>
              <Field label="Farming mode">
                <select className="field" value={form.farming_mode} onChange={upd('farming_mode')}>
                  {MODES.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
                </select>
              </Field>
            </Grid>
            <div className="mt-4">
              <p className="eyebrow mb-2">Main crops</p>
              <div className="flex flex-wrap gap-2">
                {CROPS.map(c => (
                  <button key={c} type="button" onClick={() => toggleCrop(c)}
                    className={crops.includes(c) ? 'chip chip-active' : 'chip'}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </Section>

          <Section title="Government document (optional)">
            <Grid>
              <Field label="Document type">
                <select className="field" value={form.govt_doc_type} onChange={upd('govt_doc_type')}>
                  {DOC_TYPES.map(d => <option key={d.v} value={d.v}>{d.l}</option>)}
                </select>
              </Field>
              <Field label="Last 4 digits">
                <input className="field" inputMode="numeric" maxLength={4} pattern="[0-9]{4}" value={form.govt_doc_last4} onChange={upd('govt_doc_last4')} placeholder="1234" />
              </Field>
            </Grid>
            <p className="mt-3 text-xs text-[color:var(--color-ink-muted)]">
              Full document number is never stored — only the last 4 digits plus a photo of the card.
            </p>
          </Section>

          <Section title="Photos">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <PhotoUpload label="Farmer photo" slot="photo" uploads={uploads} uploading={uploading} onFile={handleFile} />
              <PhotoUpload label="Field photo" slot="field" uploads={uploads} uploading={uploading} onFile={handleFile} />
              <PhotoUpload label="Govt doc photo" slot="govt" uploads={uploads} uploading={uploading} onFile={handleFile} />
            </div>
            <p className="mt-3 text-xs text-[color:var(--color-ink-muted)]">Max 5 MB each. JPG / PNG.</p>
          </Section>

          {error && (
            <div className="panel p-4" style={{ background: 'var(--color-danger-soft)', borderColor: 'var(--color-danger)' }}>
              <p className="text-sm font-medium" style={{ color: 'var(--color-danger-deep)' }}>{error}</p>
              {error.toLowerCase().includes('mentor') && (
                <p className="mt-2 text-xs" style={{ color: 'var(--color-danger-deep)' }}>
                  You may be logged in as Admin in this browser. Open an Incognito window and log in with your Mentor phone number.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button type="submit" className="btn-big" disabled={submitting || !!uploading}>
              {submitting ? 'Sending request…' : 'Send request to Admin'}
            </button>
            <Link href="/mentor" className="btn-3d-ghost">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel p-5 sm:p-6">
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </div>
  )
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow block mb-1">{label}</span>
      {children}
    </label>
  )
}

function PhotoUpload({ label, slot, uploads, uploading, onFile }: {
  label: string; slot: UploadSlot
  uploads: Record<UploadSlot, string | null>; uploading: UploadSlot | null
  onFile: (slot: UploadSlot, file: File | null) => void
}) {
  const done = !!uploads[slot]
  const busy = uploading === slot
  return (
    <label className={`block rounded-lg border-2 border-dashed p-4 cursor-pointer text-center transition ${done ? 'border-[color:var(--color-leaf)] bg-[color:var(--color-leaf-soft)]' : 'border-[color:var(--color-rule-strong)] hover:border-[color:var(--color-leaf)]'}`}>
      <input type="file" accept="image/*" capture="environment" className="hidden"
        disabled={busy} onChange={e => onFile(slot, e.target.files?.[0] ?? null)} />
      <p className="eyebrow">{label}</p>
      <p className="mt-2 text-xs">
        {busy ? 'Uploading…' : done ? '✓ Uploaded' : 'Tap to choose or take photo'}
      </p>
    </label>
  )
}
