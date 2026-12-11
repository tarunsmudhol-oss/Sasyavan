import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import EditFarmerForm from './EditFarmerForm'

export default async function EditFarmerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, phone, sv_code, status, village, district, state')
    .eq('id', id).eq('role', 'farmer').maybeSingle()

  if (!profile) notFound()

  const { data: details } = await supabase
    .from('farmer_details')
    .select('land_size_acres, farming_mode, main_crops, age, gender, address_line, govt_doc_type, govt_doc_last4')
    .eq('profile_id', id).maybeSingle()

  return <EditFarmerForm profile={profile} details={details ?? null} />
}
