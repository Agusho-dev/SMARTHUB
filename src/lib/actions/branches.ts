'use server'

import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { getPlanLimits, PLAN_DISPLAY_NAMES } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'
import { revalidatePath } from 'next/cache'

async function checkBranchLimit(scoped: Awaited<ReturnType<typeof createOrgScopedAdmin>>) {
  const { data: org } = await scoped.from('organizations').select('plan').eq('id', scoped.org_id).single()
  const plan = (org?.plan ?? 'basic') as OrgPlan
  const limits = getPlanLimits(plan)

  const { count } = await scoped.from('branches').select('id', { count: 'exact', head: true }).eq('org_id', scoped.org_id)

  if ((count ?? 0) >= limits.maxBranches) {
    return {
      allowed: false as const,
      error: `Límite alcanzado: ${limits.maxBranches} sucursal${limits.maxBranches === 1 ? '' : 'es'} en plan ${PLAN_DISPLAY_NAMES[plan]}. Actualizá tu plan para agregar más.`,
    }
  }
  return { allowed: true as const }
}

export async function createBranchAction(input: {
  name: string
  address?: string | null
  phone?: string | null
  open_time?: string
  close_time?: string
}) {
  const scoped = await createOrgScopedAdmin()

  const check = await checkBranchLimit(scoped)
  if (!check.allowed) return { error: check.error }

  const { data: branch, error } = await scoped.from('branches').insert({
    org_id: scoped.org_id,
    name: input.name,
    address: input.address || null,
    phone: input.phone || null,
    open_time: input.open_time || '09:00',
    close_time: input.close_time || '20:00',
  }).select('id').single()

  if (error) {
    console.error('createBranch error:', error)
    return { error: 'No se pudo crear el registro' }
  }

  revalidatePath('/dashboard/sucursales')
  return { success: true, branchId: branch.id }
}

export async function updateBranchAction(branchId: string, input: {
  name: string
  address?: string | null
  phone?: string | null
  open_time?: string
  close_time?: string
}) {
  const scoped = await createOrgScopedAdmin()

  const { error } = await scoped.from('branches').update({
    name: input.name,
    address: input.address || null,
    phone: input.phone || null,
    open_time: input.open_time || '09:00',
    close_time: input.close_time || '20:00',
  }).eq('id', branchId).eq('org_id', scoped.org_id)

  if (error) {
    console.error('updateBranch error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  revalidatePath('/dashboard/sucursales')
  return { success: true }
}

export async function toggleBranchActive(branchId: string, isActive: boolean) {
  const scoped = await createOrgScopedAdmin()

  const { error } = await scoped.from('branches').update({ is_active: isActive }).eq('id', branchId).eq('org_id', scoped.org_id)

  if (error) {
    console.error('toggleBranchActive error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  revalidatePath('/dashboard/sucursales')
  return { success: true }
}
