import { createClient } from '@/lib/supabase/server'
import { getOrgFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { SueldosClient } from './sueldos-client'
import { FeatureGate } from '@/components/dashboard/feature-gate'
import type { Metadata } from 'next'
import type { OrgPlan } from '@/lib/types/database'

export const metadata: Metadata = {
  title: 'Sueldos',
}

export default async function SueldosPage() {
  const org = await getOrgFromUser()
  if (!org) redirect('/login')
  const orgId = org.orgId

  const supabase = await createClient()
  const [{ data: branches }, { data: barbersRaw }, { data: payments }] = await Promise.all([
    supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase
      .from('staff')
      .select('id, full_name, commission_pct, branch_id, salary_configs(*)')
      .eq('org_id', orgId)
      .eq('role', 'barber')
      .eq('is_active', true)
      .order('full_name'),
    supabase
      .from('salary_payments')
      .select('*, staff:staff(id, full_name, branch_id)')
      .eq('org_id', orgId)
      .order('period_start', { ascending: false })
      .limit(100),
  ])

  return (
    <FeatureGate feature="salary_management" currentPlan={org.plan as OrgPlan}>
      <SueldosClient
        branches={branches ?? []}
        barbers={barbersRaw ?? []}
        payments={payments ?? []}
      />
    </FeatureGate>
  )
}
