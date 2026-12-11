'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function LoginPage() {
  const supabase = createClient()
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [loading, setLoading] = useState(false)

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
    const { data, error } = await supabase.auth.verifyOtp({
      phone: fullPhone, token: otp, type: 'sms',
    })
    setLoading(false)
    if (error) return toast.error(error.message)
    if (!data?.session) return toast.error('No session after verify')
    window.location.href = '/dashboard'
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sasyavan" className="h-28 sm:h-32 w-auto mx-auto" />
          </Link>
          <p className="mt-1 text-sm text-[color:var(--color-ink-soft)]">सस्यवान् · rich in crops</p>
        </div>

        <div className="panel p-6 sm:p-8">
          <div className="text-center mb-6">
            <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Welcome back</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">Login</h1>
            <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
              {step === 'phone' ? 'Enter your mobile to receive an OTP' : `Verify the code sent to +91 ${phone}`}
            </p>
          </div>

          {step === 'phone' ? (
            <div className="space-y-5">
              <div>
                <label className="eyebrow">Mobile number</label>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center justify-center rounded-[10px] border border-[color:var(--color-rule-strong)] bg-[color:var(--color-bg-2)] px-4 py-3 text-sm font-medium text-[color:var(--color-ink-soft)]">
                    +91
                  </div>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98765 43210"
                    inputMode="numeric"
                    maxLength={10}
                    className="field flex-1"
                    onKeyDown={(e) => e.key === 'Enter' && sendOtp()}
                  />
                </div>
              </div>

              <button
                onClick={sendOtp}
                disabled={loading || phone.length !== 10}
                className="btn-big w-full"
              >
                {loading ? 'Sending…' : 'Send OTP'}
              </button>

              <p className="text-xs text-center text-[color:var(--color-ink-muted)]">
                We&rsquo;ll send a one-time code. Your number stays private.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <label className="eyebrow">6-digit code</label>
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  placeholder="123456"
                  className="field mt-2 text-center text-xl font-display tracking-[0.3em] font-bold"
                  onKeyDown={(e) => e.key === 'Enter' && verifyOtp()}
                />
              </div>

              <button
                onClick={verifyOtp}
                disabled={loading || otp.length !== 6}
                className="btn-big w-full"
              >
                {loading ? 'Verifying…' : 'Login'}
              </button>

              <button
                onClick={() => { setStep('phone'); setOtp('') }}
                className="w-full text-sm text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]"
              >
                ← Wrong number? Change it
              </button>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-[color:var(--color-ink-soft)]">
          Don&rsquo;t have an account?{' '}
          <Link href="/register" className="font-medium text-[color:var(--color-leaf)] hover:underline">
            Apply as Mentor
          </Link>
        </p>
        <p className="mt-2 text-center text-xs text-[color:var(--color-ink-muted)]">
          Farmers and Shramiks are registered by their Mentor.
        </p>
      </div>
    </div>
  )
}
