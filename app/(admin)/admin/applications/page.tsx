import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { ApplicationsTable } from './ApplicationsTable'

export default async function AdminApplicationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = await createAdminClient()
  const { data: profile } = await db.from('profiles').select('dealership').eq('id', user.id).single()

  const { data: applications } = await db
    .from('applications')
    .select('*, profiles!applications_customer_id_fkey(full_name, email), vehicle_listings(price, mileage, vehicles(year, make, model, trim))')
    .eq('dealer_id', profile?.dealership)
    .order('created_at', { ascending: false })

  return <ApplicationsTable applications={applications ?? []} />
}
