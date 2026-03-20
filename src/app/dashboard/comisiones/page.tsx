import { createClient } from '@/lib/supabase/server'
import { getOrgFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { ComisionesClient } from './comisiones-client'
import { FeatureGate } from '@/components/dashboard/feature-gate'
import type { Metadata } from 'next'
import type { OrgPlan } from '@/lib/types/database'

export const metadata: Metadata = {
  title: 'Comisiones',
}

export default async function ComisionesPage() {
  const supabase = await createClient()
  const org = await getOrgFromUser()
  if (!org) redirect('/login')
  const orgId = org.orgId

  const [{ data: branches }, { data: staff }, { data: services }, { data: rules }] = await Promise.all([
    supabase.from('branches').select('id, name').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase.from('staff').select('id, full_name, branch_id').eq('org_id', orgId).eq('role', 'barber').eq('is_active', true).order('full_name'),
    supabase.from('services').select('id, name').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase
      .from('commission_rules')
      .select('*, staff:staff_id(id, full_name), service:service_id(id, name), branch:branch_id(id, name)')
      .eq('org_id', orgId)
      .order('priority'),
  ])

  return (
    <FeatureGate feature="commissions" currentPlan={org.plan as OrgPlan}>
      <ComisionesClient
        branches={branches ?? []}
        staff={staff ?? []}
        services={services ?? []}
        initialRules={rules ?? []}
      />
    </FeatureGate>
  )
}
