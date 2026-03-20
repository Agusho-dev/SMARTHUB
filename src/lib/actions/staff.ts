'use server'

import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { getPlanLimits, PLAN_DISPLAY_NAMES } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'
import { revalidatePath } from 'next/cache'

async function checkStaffLimit(
  scoped: Awaited<ReturnType<typeof createOrgScopedAdmin>>,
  branchId: string | null
) {
  const { data: org } = await scoped.from('organizations').select('plan').eq('id', scoped.org_id).single()
  const plan = (org?.plan ?? 'basic') as OrgPlan
  const limits = getPlanLimits(plan)

  if (branchId) {
    const { count } = await scoped.from('staff')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', scoped.org_id)
      .eq('branch_id', branchId)
      .eq('is_active', true)

    if ((count ?? 0) >= limits.maxStaffPerBranch) {
      return {
        allowed: false as const,
        error: `Límite alcanzado: ${limits.maxStaffPerBranch} miembros por sucursal en plan ${PLAN_DISPLAY_NAMES[plan]}. Actualizá tu plan para agregar más.`,
      }
    }
  }

  return { allowed: true as const }
}

export async function createStaffAction(input: {
  full_name: string
  branch_id?: string | null
  commission_pct?: number
  pin?: string | null
  role?: string
  role_id?: string | null
  email?: string | null
  phone?: string | null
}) {
  const scoped = await createOrgScopedAdmin()

  const check = await checkStaffLimit(scoped, input.branch_id ?? null)
  if (!check.allowed) return { error: check.error }

  const { data: inserted, error } = await scoped.from('staff').insert({
    org_id: scoped.org_id,
    full_name: input.full_name,
    branch_id: input.branch_id || null,
    commission_pct: input.commission_pct ?? 50,
    pin: input.pin || null,
    role: input.role || 'barber',
    role_id: input.role_id || null,
    email: input.email || null,
    phone: input.phone || null,
    is_active: true,
  }).select('id').single()

  if (error) {
    console.error('createStaff error:', error)
    return { error: 'No se pudo crear el registro' }
  }

  revalidatePath('/dashboard/barberos')
  revalidatePath('/dashboard/equipo')
  return { success: true, staffId: inserted.id }
}

export async function updateStaffAction(staffId: string, input: {
  full_name?: string
  branch_id?: string | null
  commission_pct?: number
  pin?: string | null
  role?: string
  role_id?: string | null
  email?: string | null
  phone?: string | null
}) {
  const scoped = await createOrgScopedAdmin()

  const updateData: Record<string, unknown> = {}
  if (input.full_name !== undefined) updateData.full_name = input.full_name
  if (input.branch_id !== undefined) updateData.branch_id = input.branch_id || null
  if (input.commission_pct !== undefined) updateData.commission_pct = input.commission_pct
  if (input.pin !== undefined) updateData.pin = input.pin || null
  if (input.role !== undefined) updateData.role = input.role
  if (input.role_id !== undefined) updateData.role_id = input.role_id || null
  if (input.email !== undefined) updateData.email = input.email || null
  if (input.phone !== undefined) updateData.phone = input.phone || null

  const { error } = await scoped.from('staff').update(updateData).eq('id', staffId).eq('org_id', scoped.org_id)

  if (error) {
    console.error('updateStaff error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  revalidatePath('/dashboard/barberos')
  revalidatePath('/dashboard/equipo')
  return { success: true }
}
