import { createClient } from '@/lib/supabase/server'
import { getOrgIdFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { ServiciosClient } from './servicios-client'

export default async function ServiciosPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const [{ data: services }, { data: branches }, { data: tags }, { data: barbers }, { data: commissions }] =
    await Promise.all([
      supabase.from('services').select('*, branch:branches(*)').eq('org_id', orgId).order('name'),
      supabase
        .from('branches')
        .select('*')
        .eq('org_id', orgId)
        .eq('is_active', true)
        .order('name'),
      supabase.from('service_tags').select('*').eq('org_id', orgId).order('name'),
      supabase
        .from('staff')
        .select('id, full_name, branch_id, is_active')
        .eq('org_id', orgId)
        .eq('role', 'barber')
        .eq('is_active', true)
        .order('full_name'),
      supabase
        .from('staff_service_commissions')
        .select('*')
        .eq('org_id', orgId),
    ])

  return (
    <ServiciosClient
      services={services ?? []}
      branches={branches ?? []}
      tags={tags ?? []}
      barbers={barbers ?? []}
      commissions={commissions ?? []}
    />
  )
}
