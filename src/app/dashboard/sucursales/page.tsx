import { createClient } from '@/lib/supabase/server'
import { getOrgIdFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { SucursalesClient } from './sucursales-client'

export default async function SucursalesPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const now = new Date()
  const todayStr = now.toISOString().slice(0, 10)
  const tomorrowStr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    .toISOString()
    .slice(0, 10)

  const [{ data: branches }, { data: staff }, { data: todayVisits }, { data: occupancy }] =
    await Promise.all([
      supabase.from('branches').select('*').eq('org_id', orgId).order('name'),
      supabase
        .from('staff')
        .select('id, branch_id, is_active')
        .eq('org_id', orgId)
        .eq('is_active', true),
      supabase
        .from('visits')
        .select('branch_id, amount')
        .eq('org_id', orgId)
        .gte('completed_at', todayStr)
        .lt('completed_at', tomorrowStr),
      supabase.from('branch_occupancy').select('*').eq('org_id', orgId),
    ])

  return (
    <SucursalesClient
      branches={branches ?? []}
      staff={staff ?? []}
      todayVisits={todayVisits ?? []}
      occupancy={occupancy ?? []}
    />
  )
}
