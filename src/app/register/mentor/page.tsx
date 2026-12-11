'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const EXPERTISE = [
  'Organic Farming', 'Soil Health', 'Pest Management', 'Crop Rotation',
  'Irrigation', 'Agri-Finance', 'Horticulture', 'Dairy', 'Poultry',
]
const QUALIFICATIONS = [
  'Diploma in Agriculture',
  'B.Sc Agriculture',
  'M.Sc Agriculture',
  'PhD in Agriculture',
  'Veteran Farmer (Self-taught)',
]

export default function MentorRegisterPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone')
  const [loading, setLoading] = useState(false)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [form, setForm] = useState({
    full_name: '',
    state: '',
    district: '',
    village: '',
    panchayat: '',
    qualification: 'B.Sc Agriculture',
    experience_years: '',
    expertise: [] as string[],
    aadhaar: '',
    bio: '',
  })

  const fullPhone = `+91${phone.replace(/\D/g, '')}`

  async function sendOtp() {
    const digits = phone.replace(/\D/g, '')
    if (digits.length !== 10) return toast.error('Enter your 10-digit mobile number')
    setPhone(digits)
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({ phone: `+91${digits}` })
    setLoading(false)
    if (error) return toast.error(error.message)
    toast.success(`OTP sent to +91 ${digits}`)
    setStep('otp')
  }

  async function verifyOtp() {
    setLoading(true)
    const { error } = await supabase.auth.verifyOtp({
      phone: fullPhone, token: otp, type: 'sms',
    })
    setLoading(false)
    if (error) return toast.error(error.message)
    setStep('profile')
  }

  async function submitProfile() {
    if (!form.full_name || !form.state || !form.district || !form.village || !form.panchayat) {
      return toast.error('Name, state, district, village, panchayat are required')
    }
    const aadhaarClean = form.aadhaar.replace(/\D/g, '')
    if (aadhaarClean && aadhaarClean.length !== 12) {
      return toast.error('Aadhaar must be 12 digits (or leave blank)')
    }
    setLoading(true)
    const res = await fetch('/api/register/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        phone: fullPhone,
        experience_years: parseInt(form.experience_years) || 0,
        aadhaar: aadhaarClean || null,
      }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Application failed')
    toast.success('Application submitted. Admin review pending.')
    router.push('/pending')
  }

  return (
    <div className="min-h-screen py-12">
      <div className="mx-auto max-w-lg px-6">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>
          Mentor application · Step {step === 'phone' ? '1' : step === 'otp' ? '2' : '3'} of 3
        </p>
        <h1 className="mt-2 font-display text-5xl font-bold">
          {step === 'phone' && 'Apply as Mentor'}
          {step === 'otp' && 'Verify your number'}
          {step === 'profile' && 'Your credentials'}
        </h1>

        <div className="panel mt-8 p-7 space-y-5">
          {step === 'phone' && (
            <>
              <div>
                <label className="eyebrow">Mobile number</label>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center justify-center rounded-xl border border-[color:var(--color-rule)] bg-[color:var(--color-bg)] px-4 py-3.5 text-sm text-[color:var(--color-ink-soft)]">
                    +91
                  </div>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98765 43210"
                    inputMode="numeric"
                    maxLength={10}
                    className="field flex-1"
                  />
                </div>
              </div>
              <button onClick={sendOtp} disabled={loading} className="btn-big w-full">
                {loading ? 'Sending…' : 'Send OTP'}
              </button>
            </>
          )}

          {step === 'otp' && (
            <>
              <div>
                <label className="eyebrow">OTP sent to +91 {phone}</label>
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength={6}
                  className="field mt-2"
                />
              </div>
              <button onClick={verifyOtp} disabled={loading} className="btn-big w-full">
                {loading ? 'Verifying…' : 'Verify'}
              </button>
            </>
          )}

          {step === 'profile' && (
            <>
              <Field label="Full name">
                <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="field" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="State">
                  <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="field" />
                </Field>
                <Field label="District">
                  <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="field" />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Village / Town">
                  <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="field" />
                </Field>
                <Field label="Gram Panchayat">
                  <input value={form.panchayat} onChange={(e) => setForm({ ...form, panchayat: e.target.value })} className="field" />
                </Field>
              </div>
              <Field label="Qualification">
                <select value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="field">
                  {QUALIFICATIONS.map(q => <option key={q} value={q}>{q}</option>)}
                </select>
              </Field>
              <Field label="Years of experience">
                <input type="number" min={0} value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} className="field" />
              </Field>
              <div>
                <p className="eyebrow mb-3">Expertise</p>
                <div className="flex flex-wrap gap-2">
                  {EXPERTISE.map(x => {
                    const active = form.expertise.includes(x)
                    return (
                      <button key={x} type="button"
                        onClick={() => setForm({
                          ...form,
                          expertise: active ? form.expertise.filter(e => e !== x) : [...form.expertise, x]
                        })}
                        className={`chip ${active ? 'chip-active' : ''}`}>
                        {x}
                      </button>
                    )
                  })}
                </div>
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
              <Field label="Short bio (what you offer farmers)">
                <textarea
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  rows={3}
                  className="field"
                  placeholder="e.g. 10 years at Anand Agricultural University. Specialty in soil testing and pest management for cotton and wheat."
                />
              </Field>
              <button onClick={submitProfile} disabled={loading} className="btn-big w-full">
                {loading ? 'Submitting…' : 'Submit application'}
              </button>
            </>
          )}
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
