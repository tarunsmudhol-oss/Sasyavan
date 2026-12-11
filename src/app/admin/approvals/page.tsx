import { createClient } from '@/lib/supabase/server'
import ApprovalCard from './ApprovalCard'

type Target = {
  id: string
  full_name: string
  phone: string
  role: string
  sv_code: string | null
  state: string | null
  district: string | null
  village: string | null
  created_by: string | null
}

type Request = {
  id: string
  request_type: 'mentor_application' | 'farmer_registration' | 'worker_registration'
  status: 'pending' | 'approved' | 'rejected' | 'escalated'
  created_at: string
  target: Target | null
}

type FarmerDetails = {
  profile_id: string
  land_size_acres: number | null
  farming_mode: string | null
  main_crops: string[] | null
  age: number | null
  gender: string | null
  address_line: string | null
  govt_doc_type: string | null
  govt_doc_last4: string | null
  photo_url: string | null
  field_photo_url: string | null
  govt_doc_url: string | null
  mentor_id: string | null
}

type WorkerDetails = {
  profile_id: string
  skills: string[] | null
  experience_years: number | null
  is_mukadam: boolean | null
  crew_size: number | null
  photo_url?: string | null
}

type MentorLite = { id: string; full_name: string; phone: string; sv_code: string | null }

export default async function ApprovalsPage() {
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('approval_requests')
    .select(`id, request_type, status, created_at,
      target:profiles!approval_requests_target_profile_id_fkey (
        id, full_name, phone, role, sv_code, state, district, village, created_by
      )`)
    .in('status', ['pending', 'escalated'])
    .order('created_at', { ascending: true })

  const requests = (rows ?? []) as unknown as Request[]

  // Batch fetch farmer_details, worker_details, mentor profiles, signed URLs
  const farmerIds = requests.filter(r => r.target?.role === 'farmer').map(r => r.target!.id)
  const workerIds = requests.filter(r => r.target?.role === 'worker').map(r => r.target!.id)
  const mentorIds = Array.from(new Set(
    requests.map(r => r.target?.created_by).filter((x): x is string => !!x)
  ))

  let farmerDetailsMap: Record<string, FarmerDetails> = {}
  let workerDetailsMap: Record<string, WorkerDetails> = {}
  let mentorMap: Record<string, MentorLite> = {}

  if (farmerIds.length > 0) {
    const { data } = await supabase.from('farmer_details')
      .select('profile_id, land_size_acres, farming_mode, main_crops, age, gender, address_line, govt_doc_type, govt_doc_last4, photo_url, field_photo_url, govt_doc_url, mentor_id')
      .in('profile_id', farmerIds)
    farmerDetailsMap = Object.fromEntries((data ?? []).map((d: FarmerDetails) => [d.profile_id, d]))
  }
  if (workerIds.length > 0) {
    const { data } = await supabase.from('worker_details')
      .select('profile_id, skills, experience_years, is_mukadam, crew_size, photo_url')
      .in('profile_id', workerIds)
    workerDetailsMap = Object.fromEntries((data ?? []).map((d: WorkerDetails) => [d.profile_id, d]))
  }
  if (mentorIds.length > 0) {
    const { data } = await supabase.from('profiles')
      .select('id, full_name, phone, sv_code')
      .in('id', mentorIds)
    mentorMap = Object.fromEntries((data ?? []).map((m: MentorLite) => [m.id, m]))
  }

  // Signed URLs for all photos
  const allPaths = Object.values(farmerDetailsMap).flatMap(d =>
    [d.photo_url, d.field_photo_url, d.govt_doc_url].filter((x): x is string => !!x)
  ).concat(Object.values(workerDetailsMap).map(d => d.photo_url).filter((x): x is string => !!x))

  const signedMap: Record<string, string> = {}
  if (allPaths.length > 0) {
    const { data: signed } = await supabase.storage.from('farmer-docs').createSignedUrls(allPaths, 3600)
    for (const s of signed ?? []) {
      if (s.path && s.signedUrl) signedMap[s.path] = s.signedUrl
    }
  }

  return (
    <div>
      <p className="eyebrow" style={{ color: 'var(--color-leaf)' }}>Approval queue</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
        {requests.length} request{requests.length === 1 ? '' : 's'} waiting
      </h1>
      <p className="mt-2 text-sm text-[color:var(--color-ink-soft)]">
        Review full details before approving. Rejected farmers can be re-submitted by their mentor.
      </p>

      <div className="mt-8 space-y-4">
        {requests.length === 0 && (
          <div className="panel p-10 text-center text-sm text-[color:var(--color-ink-soft)]">
            All clear — no pending requests.
          </div>
        )}
        {requests.map(r => {
          const target = r.target
          if (!target) return null
          const fd = farmerDetailsMap[target.id]
          const wd = workerDetailsMap[target.id]
          const mentor = target.created_by ? mentorMap[target.created_by] : null
          return (
            <ApprovalCard
              key={r.id}
              request={{
                id: r.id, request_type: r.request_type, status: r.status, created_at: r.created_at,
              }}
              target={target}
              farmerDetails={fd ?? null}
              workerDetails={wd ?? null}
              mentor={mentor}
              photos={{
                farmer: fd?.photo_url ? signedMap[fd.photo_url] ?? null : null,
                field: fd?.field_photo_url ? signedMap[fd.field_photo_url] ?? null : null,
                govt: fd?.govt_doc_url ? signedMap[fd.govt_doc_url] ?? null : null,
                worker: wd?.photo_url ? signedMap[wd.photo_url] ?? null : null,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
