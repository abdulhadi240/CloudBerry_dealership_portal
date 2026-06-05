import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, dealership')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { email, listing_id } = await req.json()

  if (!email) {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 })
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
  const redirectTo = listing_id
    ? `${siteUrl}/dashboard?car_id=${listing_id}`
    : `${siteUrl}/dashboard`

  const adminClient = await createAdminClient()

  // Invite user — Supabase sends a magic link email to set password
  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { dealership: profile.dealership, role: 'user' },
  })

  if (inviteError) {
    return NextResponse.json({ error: inviteError.message }, { status: 400 })
  }

  // Create profile row for the invited user
  if (inviteData.user) {
    await adminClient.from('profiles').upsert({
      id: inviteData.user.id,
      email,
      role: 'user',
      dealership: profile.dealership,
    })

    // Record invitation
    await adminClient.from('customer_invitations').insert({
      email,
      dealer_id: profile.dealership,
      listing_id: listing_id ?? null,
      created_by: user.id,
      status: 'pending',
    })
  }

  return NextResponse.json({ success: true })
}
