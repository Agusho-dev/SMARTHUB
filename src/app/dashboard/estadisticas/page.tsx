import { fetchStats } from '@/lib/actions/stats'
import { EstadisticasClient } from './estadisticas-client'
import { getOrgFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { FeatureGate } from '@/components/dashboard/feature-gate'
import type { OrgPlan } from '@/lib/types/database'

export default async function EstadisticasPage() {
  const org = await getOrgFromUser()
  if (!org) redirect('/login')

  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)

  const data = await fetchStats(from.toISOString(), to.toISOString())

  return (
    <FeatureGate feature="advanced_stats" currentPlan={org.plan as OrgPlan}>
      <EstadisticasClient initialData={data} />
    </FeatureGate>
  )
}
