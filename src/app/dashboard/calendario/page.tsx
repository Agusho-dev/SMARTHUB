import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getOrgIdFromUser } from '@/lib/org-context'
import { CalendarioClient } from './calendario-client'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Calendario laboral',
}

export default async function CalendarioPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const [{ data: branches }, { data: barbers }] = await Promise.all([
    supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase
      .from('staff')
      .select('id, full_name, branch_id, staff_schedules(*), staff_schedule_exceptions(*)')
      .eq('org_id', orgId)
      .eq('role', 'barber')
      .eq('is_active', true)
      .order('full_name'),
  ])
  return <CalendarioClient branches={branches ?? []} barbers={barbers ?? []} />
}
