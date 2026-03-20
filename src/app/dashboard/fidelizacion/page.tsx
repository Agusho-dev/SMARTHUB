import { createClient } from '@/lib/supabase/server'
import { getOrgFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { FidelizacionClient } from './fidelizacion-client'
import { FeatureGate } from '@/components/dashboard/feature-gate'
import type { OrgPlan } from '@/lib/types/database'

export default async function FidelizacionPage() {
  const supabase = await createClient()
  const org = await getOrgFromUser()
  if (!org) redirect('/login')
  const orgId = org.orgId

  // Fetch branches for config filtering
  const { data: branches } = await supabase
    .from('branches')
    .select('id, name')
    .eq('org_id', orgId)
    .order('name')

  // Fetch reward configs
  const { data: configs } = await supabase
    .from('rewards_config')
    .select('*')
    .eq('org_id', orgId)

  // Fetch top points balances with clients
  const { data: topClients } = await supabase
    .from('client_points')
    .select('points_balance, total_earned, total_redeemed, clients(name, phone, email), branches(name)')
    .eq('org_id', orgId)
    .order('points_balance', { ascending: false })
    .limit(50)

  return (
    <FeatureGate feature="loyalty_program" currentPlan={org.plan as OrgPlan}>
      <FidelizacionClient
        branches={branches || []}
        initialConfigs={configs || []}
        topClients={(topClients as any) || []}
      />
    </FeatureGate>
  )
}
