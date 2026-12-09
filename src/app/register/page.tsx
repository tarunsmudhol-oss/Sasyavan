'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const CROPS = ['Wheat', 'Rice', 'Maize', 'Cotton', 'Sugarcane', 'Soybean', 'Pulses', 'Vegetables', 'Fruits']
const MODES = [
  { value: 'traditional', label: 'Traditional' },
  { value: 'organic', label: 'Organic' },
  { value: 'modern', label: 'Modern' },
] as const

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState<'phone' | 'otp' | 'profile'>('phone')
  const [loading, setLoading] = useState(false)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [form, setForm] = useState({
    full_name: '', state: '', district: '', village: '',
    land_size_acres: '', farming_mode: 'traditional' as typeof MODES[number]['value'],
    main_crops: [] as string[],
  })

  async function sendOtp() {
    if (!/^\+91\d{10}$/.test(phone)) return toast.error('Enter +91 followed by 10 digits')
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({ phone })
    setLoading(false)
    if (error) return toast.error(error.message)
    toast.success('OTP sent')
    setStep('otp')
  }

  async function verifyOtp() {
    setLoading(true)
    const { error } = await supabase.auth.verifyOtp({ phone, token: otp, type: 'sms' })
    setLoading(false)
    if (error) return toast.error(error.message)
    setStep('profile')
  }

  async function submitProfile() {
    if (!form.full_name || !form.state || !form.district || !form.village) {
      return toast.error('Name, state, district, village are required')
    }
    setLoading(true)
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, phone, land_size_acres: parseFloat(form.land_size_acres) || null }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Registration failed')
    toast.success(`Welcome. Your code: ${data.sv_code}`)
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen py-12">
      <div className="mx-auto max-w-lg px-6">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>
          Step {step === 'phone' ? '1' : step === 'otp' ? '2' : '3'} of 3
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold">
          {step === 'phone' && 'Register as farmer'}
          {step === 'otp' && 'Verify your number'}
          {step === 'profile' && 'Tell us about your farm'}
        </h1>

        <div className="card mt-8 p-6 space-y-5">
          {step === 'phone' && (
            <>
              <Field label="Phone number">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91XXXXXXXXXX" className="field" />
              </Field>
              <button onClick={sendOtp} disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending…' : 'Send OTP'}
              </button>
              <p className="text-xs text-[color:var(--color-ink-soft)]">
                We&rsquo;ll send a one-time code. Your number stays private and is never shown to other farmers.
              </p>
            </>
          )}

          {step === 'otp' && (
            <>
              <Field label={`Enter OTP sent to ${phone}`}>
                <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" className="field" />
              </Field>
              <button onClick={verifyOtp} disabled={loading} className="btn-primary w-full">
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
              <Field label="Village / Town">
                <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="field" />
              </Field>
              <Field label="Land size (acres)">
                <input type="number" step="0.1" value={form.land_size_acres} onChange={(e) => setForm({ ...form, land_size_acres: e.target.value })} className="field" />
              </Field>

              <div>
                <p className="eyebrow mb-2">Farming mode</p>
                <div className="flex gap-2">
                  {MODES.map((m) => (
                    <button key={m.value} type="button" onClick={() => setForm({ ...form, farming_mode: m.value })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                        form.farming_mode === m.value
                          ? 'border-[color:var(--color-leaf)] bg-[color:var(--color-leaf)] text-white'
                          : 'border-[color:var(--color-rule)] bg-white text-[color:var(--color-ink)]'
                      }`}>
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="eyebrow mb-2">Main crops</p>
                <div className="flex flex-wrap gap-2">
                  {CROPS.map((crop) => {
                    const active = form.main_crops.includes(crop)
                    return (
                      <button key={crop} type="button"
                        onClick={() => setForm({ ...form, main_crops: active ? form.main_crops.filter(c => c !== crop) : [...form.main_crops, crop] })}
                        className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                          active
                            ? 'border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-white'
                            : 'border-[color:var(--color-rule)] bg-white'
                        }`}>
                        {crop}
                      </button>
                    )
                  })}
                </div>
              </div>

              <button onClick={submitProfile} disabled={loading} className="btn-primary w-full">
                {loading ? 'Creating…' : 'Complete registration'}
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
      <div className="mt-1.5">{children}</div>
    </div>
  )
}