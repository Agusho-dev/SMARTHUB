import { createClient } from '@/lib/supabase/server'
import { getOrgIdFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { IncentivosClient } from './incentivos-client'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Incentivos',
}

export default async function IncentivosPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const today = new Date()
  const defaultPeriod = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`

  const [{ data: branches }, { data: rules }, { data: barbers }, { data: achievements }] = await Promise.all([
    supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase.from('incentive_rules').select('*').eq('org_id', orgId).order('name'),
    supabase.from('staff').select('id, full_name, branch_id').eq('org_id', orgId).eq('role', 'barber').eq('is_active', true).order('full_name'),
    supabase.from('incentive_achievements').select('*, rule:incentive_rules(name)').eq('org_id', orgId).eq('period_label', defaultPeriod),
  ])

  return (
    <IncentivosClient
      branches={branches ?? []}
      rules={rules ?? []}
      barbers={barbers ?? []}
      achievements={achievements ?? []}
      defaultPeriod={defaultPeriod}
    />
  )
}
