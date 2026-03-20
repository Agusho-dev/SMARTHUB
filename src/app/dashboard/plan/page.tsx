import { fetchPlanUsage } from '@/lib/actions/plan'
import { PLAN_LIMITS, PLAN_DISPLAY_NAMES } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'
import { PlanClient } from './plan-client'

export const dynamic = 'force-dynamic'

export default async function PlanPage() {
  const usage = await fetchPlanUsage()

  if ('error' in usage) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight">Plan</h2>
        <p className="text-destructive">{usage.error}</p>
      </div>
    )
  }

  const allPlans = (['basic', 'pro', 'enterprise'] as OrgPlan[]).map((p) => ({
    id: p,
    name: PLAN_DISPLAY_NAMES[p],
    limits: PLAN_LIMITS[p],
    current: p === usage.plan,
  }))

  return <PlanClient usage={usage} allPlans={allPlans} />
}
