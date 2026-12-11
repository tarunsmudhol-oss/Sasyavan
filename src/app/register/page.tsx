import Link from 'next/link'

export default function RegisterLanding() {
  return (
    <div className="min-h-screen py-12">
      <div className="mx-auto max-w-xl px-6">
        <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Join Sasyavan</p>
        <h1 className="mt-2 font-display text-5xl font-bold">Who are you?</h1>

        <div className="mt-10 space-y-5">
          <Link href="/register/mentor" className="btn-big">
            Apply as Mentor
          </Link>
          <Link href="/login" className="btn-big btn-big-dark">
            Login with Phone
          </Link>
        </div>

        <p className="mt-10 text-sm text-[color:var(--color-ink-soft)] text-center">
          Farmers &amp; Shramiks are registered by their Mentor, not themselves.
        </p>
        <p className="mt-2 text-sm text-center">
          <Link href="/" className="text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)] underline">← Back to home</Link>
        </p>
      </div>
    </div>
  )
}
