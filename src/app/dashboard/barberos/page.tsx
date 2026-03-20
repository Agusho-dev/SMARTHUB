import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getOrgIdFromUser } from '@/lib/org-context'
import { BarberosClient } from './barberos-client'

export default async function BarberosPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const now = new Date()
  const todayStr = now.toISOString().slice(0, 10)
  const tomorrowStr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    .toISOString()
    .slice(0, 10)

  const [{ data: barbers }, { data: branches }, { data: todayVisits }, { data: roles }] = await Promise.all([
    supabase
      .from('staff')
      .select('*, branch:branches(*)')
      .eq('org_id', orgId)
      .order('full_name'),
    supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase
      .from('visits')
      .select('barber_id, amount')
      .eq('org_id', orgId)
      .gte('completed_at', todayStr)
      .lt('completed_at', tomorrowStr),
    supabase.from('roles').select('*').eq('org_id', orgId).order('name'),
  ])

  return (
    <BarberosClient
      barbers={barbers ?? []}
      branches={branches ?? []}
      todayVisits={todayVisits ?? []}
      roles={roles ?? []}
    />
  )
}
