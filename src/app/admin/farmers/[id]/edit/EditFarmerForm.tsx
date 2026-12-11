'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'

type Profile = {
  id: string; full_name: string; phone: string; sv_code: string | null; status: string
  village: string | null; district: string | null; state: string | null
}
type Details = {
  land_size_acres: number | null; farming_mode: string | null; main_crops: string[] | null
  age: number | null; gender: string | null; address_line: string | null
  govt_doc_type: string | null; govt_doc_last4: string | null
}

const CROPS = ['Wheat', 'Rice', 'Cotton', 'Sugarcane', 'Maize', 'Pulses', 'Groundnut', 'Soybean', 'Vegetables', 'Fruits', 'Spices', 'Other']
const MODES = [
  { v: 'organic', l: 'Organic' }, { v: 'traditional', l: 'Traditional' }, { v: 'modern', l: 'Modern' },
]
const STATUSES = ['active', 'pending', 'suspended', 'rejected']
const GENDERS = [
  { v: 'male', l: 'Male' }, { v: 'female', l: 'Female' },
  { v: 'other', l: 'Other' }, { v: 'prefer_not', l: 'Prefer not to say' },
]
const DOC_TYPES = [
  { v: 'aadhaar', l: 'Aadhaar' }, { v: 'voter_id', l: 'Voter ID' },
  { v: 'ration', l: 'Ration Card' }, { v: 'other', l: 'Other' },
]

export default function EditFarmerForm({ profile, details }: { profile: Profile; details: Details | null }) {
  const router = useRouter()

  const [form, setForm] = useState({
    full_name: profile.full_name,
    phone: profile.phone.replace(/^\+91/, ''),
    status: profile.status,
    village: profile.village ?? '',
    district: profile.district ?? '',
    state: profile.state ?? '',
    address_line: details?.address_line ?? '',
    age: details?.age?.toString() ?? '',
    gender: details?.gender ?? '',
    land_size_acres: details?.land_size_acres?.toString() ?? '',
    farming_mode: details?.farming_mode ?? 'organic',
    govt_doc_type: details?.govt_doc_type ?? 'aadhaar',
    govt_doc_last4: details?.govt_doc_last4 ?? '',
  })
  const [crops, setCrops] = useState<string[]>(details?.main_crops ?? [])
  const [saving, setSaving] = useState(false)

  const upd = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })
  const toggleCrop = (c: string) => setCrops(crops.includes(c) ? crops.filter(x => x !== c) : [...crops, c])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const res = await fetch('/api/admin/edit-farmer', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmer_id: profile.id,
        full_name: form.full_name,
        phone: `+91${form.phone.replace(/\D/g, '')}`,
        status: form.status,
        village: form.village, district: form.district, state: form.state,
        address_line: form.address_line || null,
        age: form.age ? Number(form.age) : null,
        gender: form.gender || null,
        land_size_acres: form.land_size_acres ? Number(form.land_size_acres) : null,
        farming_mode: form.farming_mode,
        main_crops: crops,
        govt_doc_type: form.govt_doc_type || null,
        govt_doc_last4: form.govt_doc_last4 || null,
      }),
    })
    const data = await res.json()
    setSaving(false)
    if (!res.ok) return toast.error(data.error || 'Save failed')
    toast.success('Farmer updated')
    router.push('/admin/farmers')
    router.refresh()
  }

  return (
    <div className="max-w-2xl">
      <Link href="/admin/farmers" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← All farmers</Link>
      <p className="mt-4 eyebrow" style={{ color: 'var(--color-leaf)' }}>Edit farmer · {profile.sv_code}</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">{profile.full_name}</h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">Fix typos or update any detail. Changing status can suspend or re-activate the farmer.</p>

      <form onSubmit={save} className="mt-8 space-y-6">
        <Section title="Account">
          <Grid>
            <Field label="Full name"><input className="field" value={form.full_name} onChange={upd('full_name')} required /></Field>
            <Field label="Phone (login)">
              <div className="flex items-center gap-2">
                <span className="text-sm text-[color:var(--color-ink-soft)]">+91</span>
                <input className="field" value={form.phone} onChange={upd('phone')} inputMode="numeric" maxLength={10} required />
              </div>
            </Field>
            <Field label="Account status">
              <select className="field" value={form.status} onChange={upd('status')}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Age"><input className="field" type="number" min={18} max={100} value={form.age} onChange={upd('age')} /></Field>
            <Field label="Gender">
              <select className="field" value={form.gender} onChange={upd('gender')}>
                <option value="">—</option>
                {GENDERS.map(g => <option key={g.v} value={g.v}>{g.l}</option>)}
              </select>
            </Field>
          </Grid>
        </Section>

        <Section title="Location">
          <Grid>
            <Field label="Village"><input className="field" value={form.village} onChange={upd('village')} required /></Field>
            <Field label="District"><input className="field" value={form.district} onChange={upd('district')} required /></Field>
            <Field label="State"><input className="field" value={form.state} onChange={upd('state')} required /></Field>
            <Field label="Address line"><input className="field" value={form.address_line} onChange={upd('address_line')} /></Field>
          </Grid>
        </Section>

        <Section title="Farm">
          <Grid>
            <Field label="Land size (acres)"><input className="field" type="number" step="0.1" min={0} value={form.land_size_acres} onChange={upd('land_size_acres')} /></Field>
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
                <button key={c} type="button" onClick={() => toggleCrop(c)} className={crops.includes(c) ? 'chip chip-active' : 'chip'}>{c}</button>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Government document">
          <Grid>
            <Field label="Document type">
              <select className="field" value={form.govt_doc_type} onChange={upd('govt_doc_type')}>
                {DOC_TYPES.map(d => <option key={d.v} value={d.v}>{d.l}</option>)}
              </select>
            </Field>
            <Field label="Last 4 digits"><input className="field" inputMode="numeric" maxLength={4} value={form.govt_doc_last4} onChange={upd('govt_doc_last4')} /></Field>
          </Grid>
        </Section>

        <div className="flex items-center gap-3">
          <button type="submit" className="btn-big" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          <Link href="/admin/farmers" className="btn-3d-ghost">Cancel</Link>
        </div>
      </form>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="panel p-5 sm:p-6"><h2 className="eyebrow mb-4">{title}</h2>{children}</div>
}
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="eyebrow block mb-1">{label}</span>{children}</label>
}
