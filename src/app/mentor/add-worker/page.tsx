'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'

const SKILLS = [
  'Ploughing', 'Sowing', 'Weeding', 'Harvesting', 'Threshing',
  'Pesticide Spraying', 'Tractor Operation', 'Irrigation',
  'Livestock Care', 'Orchard Work', 'Dairy', 'Poultry',
]

export default function AddWorkerPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    state: '',
    district: '',
    village: '',
    skills: [] as string[],
    experience_years: '',
    is_mukadam: false,
    crew_size: '',
    aadhaar: '',
  })

  async function submit() {
    const phoneDigits = form.phone.replace(/\D/g, '')
    if (phoneDigits.length !== 10) return toast.error('Shramik phone must be 10 digits')
    if (!form.full_name || !form.state || !form.district || !form.village) {
      return toast.error('Name, state, district, village are required')
    }
    if (form.skills.length === 0) return toast.error('Pick at least one skill')
    const aadhaarClean = form.aadhaar.replace(/\D/g, '')
    if (aadhaarClean && aadhaarClean.length !== 12) {
      return toast.error('Aadhaar must be 12 digits (or blank)')
    }

    setLoading(true)
    const res = await fetch('/api/mentor/add-worker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        phone: `+91${phoneDigits}`,
        experience_years: parseInt(form.experience_years) || 0,
        crew_size: form.is_mukadam ? (parseInt(form.crew_size) || 0) : 0,
        aadhaar: aadhaarClean || null,
      }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Failed to add shramik')
    toast.success(`Shramik registered. Code: ${data.sv_code}`)
    router.push('/mentor')
  }

  return (
    <div className="min-h-screen py-10">
      <div className="mx-auto max-w-lg px-6">
        <Link href="/mentor" className="text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← Mentor dashboard</Link>
        <p className="mt-6 eyebrow" style={{ color: 'var(--color-leaf)' }}>Register</p>
        <h1 className="mt-2 font-display text-5xl font-bold">Add a Shramik</h1>

        <div className="panel mt-8 p-7 space-y-5">
          <Field label="Shramik full name">
            <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="field" />
          </Field>

          <div>
            <label className="eyebrow">Shramik mobile number</label>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex items-center justify-center rounded-xl border border-[color:var(--color-rule)] bg-[color:var(--color-bg)] px-4 py-3.5 text-sm text-[color:var(--color-ink-soft)]">
                +91
              </div>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="98765 43210"
                inputMode="numeric"
                maxLength={10}
                className="field flex-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="State">
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="field" />
            </Field>
            <Field label="District">
              <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="field" />
            </Field>
          </div>

          <Field label="Village / Town">
            <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="field" />
          </Field>

          <Field label="Years of experience">
            <input type="number" min={0} value={form.experience_years}
              onChange={(e) => setForm({ ...form, experience_years: e.target.value })} className="field" />
          </Field>

          <div>
            <p className="eyebrow mb-3">Skills</p>
            <div className="flex flex-wrap gap-2">
              {SKILLS.map((s) => {
                const active = form.skills.includes(s)
                return (
                  <button key={s} type="button"
                    onClick={() => setForm({
                      ...form,
                      skills: active ? form.skills.filter(x => x !== s) : [...form.skills, s]
                    })}
                    className={`chip ${active ? 'chip-active' : ''}`}>
                    {s}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="panel p-4" style={{ background: 'rgba(10, 40, 24, 0.6)' }}>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_mukadam}
                onChange={(e) => setForm({ ...form, is_mukadam: e.target.checked })}
                className="mt-1"
              />
              <div>
                <p className="font-medium text-sm">Mukadam (crew leader)</p>
                <p className="text-xs text-[color:var(--color-ink-soft)]">Leads a crew for group hire.</p>
              </div>
            </label>
            {form.is_mukadam && (
              <div className="mt-3">
                <label className="eyebrow">Crew size</label>
                <input type="number" min={1} max={50} value={form.crew_size}
                  onChange={(e) => setForm({ ...form, crew_size: e.target.value })}
                  placeholder="e.g. 12"
                  className="field mt-2" />
              </div>
            )}
          </div>

          <Field label="Aadhaar (optional, 12 digits)">
            <input
              value={form.aadhaar}
              onChange={(e) => setForm({ ...form, aadhaar: e.target.value.replace(/\D/g, '').slice(0, 12) })}
              placeholder="XXXX XXXX XXXX"
              inputMode="numeric"
              maxLength={12}
              className="field"
            />
          </Field>

          <button onClick={submit} disabled={loading} className="btn-big w-full">
            {loading ? 'Submitting…' : 'Submit for approval'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="eyebrow">{label}</label>
      <div className="mt-2">{children}</div>
    </div>
  )
}
