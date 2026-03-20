import type { Organization, OrgPlan } from '@/lib/types/database'

export interface PlanLimits {
  maxBranches: number
  maxStaffPerBranch: number
  maxServices: number
  features: string[]
}

export const PLAN_LIMITS: Record<OrgPlan, PlanLimits> = {
  basic: {
    maxBranches: 1,
    maxStaffPerBranch: 5,
    maxServices: 20,
    features: [
      'queue_management',
      'client_checkin',
      'basic_stats',
      'staff_management',
    ],
  },
  pro: {
    maxBranches: 3,
    maxStaffPerBranch: 15,
    maxServices: 50,
    features: [
      'queue_management',
      'client_checkin',
      'basic_stats',
      'staff_management',
      'advanced_stats',
      'loyalty_program',
      'commissions',
      'salary_management',
      'products',
      'facial_recognition',
      'discipline_system',
    ],
  },
  enterprise: {
    maxBranches: 999,
    maxStaffPerBranch: 999,
    maxServices: 999,
    features: [
      'queue_management',
      'client_checkin',
      'basic_stats',
      'staff_management',
      'advanced_stats',
      'loyalty_program',
      'commissions',
      'salary_management',
      'products',
      'facial_recognition',
      'discipline_system',
      'custom_fields',
      'api_access',
      'custom_branding',
      'priority_support',
    ],
  },
}

export function getTrialDaysRemaining(org: Pick<Organization, 'status' | 'trial_ends_at'>): number | null {
  if (org.status !== 'trial' || !org.trial_ends_at) return null
  const now = new Date()
  const ends = new Date(org.trial_ends_at)
  const diff = Math.ceil((ends.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(0, diff)
}

export function isTrialExpired(org: Pick<Organization, 'status' | 'trial_ends_at'>): boolean {
  const days = getTrialDaysRemaining(org)
  return days !== null && days <= 0
}

export function canUseFeature(plan: OrgPlan, feature: string): boolean {
  return PLAN_LIMITS[plan].features.includes(feature)
}

export function getPlanLimits(plan: OrgPlan): PlanLimits {
  return PLAN_LIMITS[plan]
}

export const PLAN_DISPLAY_NAMES: Record<OrgPlan, string> = {
  basic: 'Básico',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

export const ROUTE_FEATURE_GATES: Record<string, string> = {
  '/dashboard/estadisticas': 'advanced_stats',
  '/dashboard/fidelizacion': 'loyalty_program',
  '/dashboard/comisiones': 'commissions',
  '/dashboard/sueldos': 'salary_management',
  '/dashboard/productos': 'products',
  '/dashboard/disciplina': 'discipline_system',
}

/** Returns the minimum plan name required for a given feature */
export function getMinPlanForFeature(feature: string): string {
  const order: OrgPlan[] = ['basic', 'pro', 'enterprise']
  for (const plan of order) {
    if (PLAN_LIMITS[plan].features.includes(feature)) {
      return PLAN_DISPLAY_NAMES[plan]
    }
  }
  return PLAN_DISPLAY_NAMES.enterprise
}

export interface PlanUsage {
  branches: { current: number; limit: number }
  staffPerBranch: { current: number; limit: number; branchName: string }[]
  services: { current: number; limit: number }
  plan: OrgPlan
  planName: string
}
