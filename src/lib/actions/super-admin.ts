'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { getServerOrgId } from '@/lib/actions/helpers'
import type { Organization, OrgPlan, OrgStatus } from '@/lib/types/database'

interface TenantSummary {
  id: string
  name: string
  slug: string
  vertical: string
  plan: OrgPlan
  status: OrgStatus
  created_at: string
  trial_ends_at: string | null
  branch_count: number
  staff_count: number
}

/**
 * Verifies the current user is a platform super-admin (owner of the first org).
 * In the future this could use a dedicated super_admins table.
 */
async function requireSuperAdmin(): Promise<void> {
  const db = createAdminClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) throw new Error('No autenticado')

  // Super admin = owner of the first-created organization
  const { data: firstOrg } = await db
    .from('organizations')
    .select('owner_user_id')
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (!firstOrg || firstOrg.owner_user_id !== user.id) {
    throw new Error('Acceso denegado: se requiere super-admin')
  }
}

export async function isSuperAdmin(): Promise<boolean> {
  try {
    await requireSuperAdmin()
    return true
  } catch {
    return false
  }
}

export async function listTenants(): Promise<{ data: TenantSummary[]; error?: string }> {
  try {
    await requireSuperAdmin()
  } catch (e) {
    return { data: [], error: (e as Error).message }
  }

  const db = createAdminClient()

  const { data: orgs, error } = await db
    .from('organizations')
    .select('id, name, slug, vertical, plan, status, created_at, trial_ends_at')
    .order('created_at', { ascending: false })

  if (error || !orgs) return { data: [], error: error?.message }

  // Fetch counts for each org
  const orgIds = orgs.map((o) => o.id)

  const [{ data: branchCounts }, { data: staffCounts }] = await Promise.all([
    db.from('branches').select('org_id').in('org_id', orgIds).eq('is_active', true),
    db.from('staff').select('org_id').in('org_id', orgIds).eq('is_active', true),
  ])

  const branchMap = new Map<string, number>()
  const staffMap = new Map<string, number>()
  branchCounts?.forEach((b) => {
    branchMap.set(b.org_id, (branchMap.get(b.org_id) ?? 0) + 1)
  })
  staffCounts?.forEach((s) => {
    staffMap.set(s.org_id, (staffMap.get(s.org_id) ?? 0) + 1)
  })

  const tenants: TenantSummary[] = orgs.map((org) => ({
    ...org,
    branch_count: branchMap.get(org.id) ?? 0,
    staff_count: staffMap.get(org.id) ?? 0,
  }))

  return { data: tenants }
}

export async function updateTenantPlan(
  orgId: string,
  plan: OrgPlan
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireSuperAdmin()
  } catch (e) {
    return { success: false, error: (e as Error).message }
  }

  const db = createAdminClient()
  const { error } = await db
    .from('organizations')
    .update({ plan })
    .eq('id', orgId)

  if (error) {
    console.error('updateTenantPlan error:', error)
    return { success: false, error: 'Ocurrió un error. Intentá de nuevo.' }
  }
  return { success: true }
}

export async function updateTenantStatus(
  orgId: string,
  status: OrgStatus
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireSuperAdmin()
  } catch (e) {
    return { success: false, error: (e as Error).message }
  }

  const db = createAdminClient()
  const { error } = await db
    .from('organizations')
    .update({ status })
    .eq('id', orgId)

  if (error) {
    console.error('updateTenantStatus error:', error)
    return { success: false, error: 'Ocurrió un error. Intentá de nuevo.' }
  }
  return { success: true }
}
