import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getOrgIdFromUser } from '@/lib/org-context'
import { ColaClient } from './cola-client'

export const metadata: Metadata = {
  title: 'Cola',
}

export default async function ColaAdminPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const [
    { data: entries },
    { data: barbers },
    { data: branches },
  ] = await Promise.all([
    supabase
      .from('queue_entries')
      .select('*, client:clients(*), barber:staff(*)')
      .eq('org_id', orgId)
      .in('status', ['waiting', 'in_progress'])
      .order('position'),
    supabase
      .from('staff')
      .select('id, full_name, branch_id, status, is_active')
      .eq('org_id', orgId)
      .eq('role', 'barber')
      .eq('is_active', true)
      .order('full_name'),
    supabase
      .from('branches')
      .select('id, name')
      .eq('org_id', orgId)
      .eq('is_active', true),
  ])

  return (
    <ColaClient
      initialEntries={entries ?? []}
      barbers={barbers ?? []}
      branches={branches ?? []}
    />
  )
}
