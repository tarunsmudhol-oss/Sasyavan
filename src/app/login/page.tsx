'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [loading, setLoading] = useState(false)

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
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen py-12">
      <div className="mx-auto max-w-md px-6">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Welcome back</p>
        <h1 className="mt-2 font-display text-4xl font-bold">Login</h1>

        <div className="card mt-8 p-6 space-y-5">
          {step === 'phone' ? (
            <>
              <div>
                <label className="eyebrow">Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91XXXXXXXXXX" className="field mt-1.5" />
              </div>
              <button onClick={sendOtp} disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending…' : 'Send OTP'}
              </button>
            </>
          ) : (
            <>
              <div>
                <label className="eyebrow">OTP for {phone}</label>
                <input value={otp} onChange={(e) => setOtp(e.target.value)} className="field mt-1.5" />
              </div>
              <button onClick={verifyOtp} disabled={loading} className="btn-primary w-full">
                {loading ? 'Verifying…' : 'Login'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}