import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'

export default async function DebugPage() {
  const supabase = await createClient()
  const { data: { user }, error: userErr } = await supabase.auth.getUser()
  const { data: { session } } = await supabase.auth.getSession()
  const cookieStore = await cookies()
  const allCookies = cookieStore.getAll()
  const supabaseCookies = allCookies.filter(c => c.name.includes('sb-') || c.name.includes('supabase'))

  let profile = null
  let profileErr = null
  if (user) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()
    profile = data
    profileErr = error
  }

  const envCheck = {
    url_set: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    url_preview: process.env.NEXT_PUBLIC_SUPABASE_URL?.slice(0, 40) + '...',
    anon_key_set: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    anon_key_length: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length ?? 0,
  }

  return (
    <div className="min-h-screen p-8 font-mono text-sm">
      <h1 className="text-2xl font-bold mb-4">Auth Debug</h1>

      <section className="mb-6">
        <h2 className="text-lg font-bold mb-2">Environment</h2>
        <pre className="bg-white p-4 rounded border rule">{JSON.stringify(envCheck, null, 2)}</pre>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-bold mb-2">Cookies ({supabaseCookies.length} Supabase cookies, {allCookies.length} total)</h2>
        <pre className="bg-white p-4 rounded border rule">{JSON.stringify(
          supabaseCookies.map(c => ({ name: c.name, value_len: c.value.length, value_preview: c.value.slice(0, 30) + '...' })),
          null, 2
        )}</pre>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-bold mb-2">supabase.auth.getUser()</h2>
        <pre className="bg-white p-4 rounded border rule">{JSON.stringify({
          user_id: user?.id ?? null,
          user_phone: user?.phone ?? null,
          user_email: user?.email ?? null,
          error: userErr?.message ?? null,
        }, null, 2)}</pre>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-bold mb-2">supabase.auth.getSession()</h2>
        <pre className="bg-white p-4 rounded border rule">{JSON.stringify({
          has_session: !!session,
          expires_at: session?.expires_at ?? null,
          user_id: session?.user?.id ?? null,
        }, null, 2)}</pre>
      </section>

      <section className="mb-6">
        <h2 className="text-lg font-bold mb-2">Profile lookup (RLS applied)</h2>
        <pre className="bg-white p-4 rounded border rule">{JSON.stringify({
          profile,
          error: profileErr?.message ?? null,
        }, null, 2)}</pre>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-2">All cookie names</h2>
        <pre className="bg-white p-4 rounded border rule">{allCookies.map(c => c.name).join('\n') || '(no cookies)'}</pre>
      </section>
    </div>
  )
}
