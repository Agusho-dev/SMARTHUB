'use server'

import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { getPlanLimits, PLAN_DISPLAY_NAMES, type PlanUsage } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'

export async function fetchPlanUsage(): Promise<PlanUsage | { error: string }> {
  const scoped = await createOrgScopedAdmin()

  const { data: org } = await scoped.from('organizations')
    .select('plan')
    .eq('id', scoped.org_id)
    .single()

  const plan = (org?.plan ?? 'basic') as OrgPlan
  const limits = getPlanLimits(plan)

  // Count branches
  const { count: branchCount } = await scoped.from('branches')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', scoped.org_id)
    .eq('is_active', true)

  // Count services
  const { count: serviceCount } = await scoped.from('services')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', scoped.org_id)
    .eq('is_active', true)

  // Count staff per branch
  const { data: branches } = await scoped.from('branches')
    .select('id, name')
    .eq('org_id', scoped.org_id)
    .eq('is_active', true)
    .order('name')

  const staffPerBranch: PlanUsage['staffPerBranch'] = []
  if (branches) {
    for (const b of branches) {
      const { count } = await scoped.from('staff')
        .select('id', { count: 'exact', head: true })
        .eq('org_id', scoped.org_id)
        .eq('branch_id', b.id)
        .eq('is_active', true)
      staffPerBranch.push({
        current: count ?? 0,
        limit: limits.maxStaffPerBranch,
        branchName: b.name,
      })
    }
  }

  return {
    branches: { current: branchCount ?? 0, limit: limits.maxBranches },
    staffPerBranch,
    services: { current: serviceCount ?? 0, limit: limits.maxServices },
    plan,
    planName: PLAN_DISPLAY_NAMES[plan],
  }
}
