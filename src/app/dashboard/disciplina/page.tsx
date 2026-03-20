import { createClient } from '@/lib/supabase/server'
import { getOrgFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { DisciplinaClient } from './disciplina-client'
import { FeatureGate } from '@/components/dashboard/feature-gate'
import type { Metadata } from 'next'
import type { OrgPlan } from '@/lib/types/database'

export const metadata: Metadata = {
  title: 'Disciplina',
}

export default async function DisciplinaPage() {
  const supabase = await createClient()
  const org = await getOrgFromUser()
  if (!org) redirect('/login')
  const orgId = org.orgId

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  const fromDate = startOfMonth.toISOString().slice(0, 10)

  const [{ data: branches }, { data: rules }, { data: barbers }, { data: events }] = await Promise.all([
    supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
    supabase.from('disciplinary_rules').select('*').eq('org_id', orgId).order('event_type').order('occurrence_number'),
    supabase.from('staff').select('id, full_name, branch_id').eq('org_id', orgId).eq('role', 'barber').eq('is_active', true).order('full_name'),
    supabase
      .from('disciplinary_events')
      .select('*, staff:staff(id, full_name, branch_id)')
      .eq('org_id', orgId)
      .gte('event_date', fromDate)
      .order('event_date', { ascending: false }),
  ])

  return (
    <FeatureGate feature="discipline_system" currentPlan={org.plan as OrgPlan}>
      <DisciplinaClient
        branches={branches ?? []}
        rules={rules ?? []}
        barbers={barbers ?? []}
        events={events ?? []}
        fromDate={fromDate}
      />
    </FeatureGate>
  )
}
