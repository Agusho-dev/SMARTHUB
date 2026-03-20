'use server'

import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { getPlanLimits, PLAN_DISPLAY_NAMES } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'
import { revalidatePath } from 'next/cache'

async function checkServiceLimit(scoped: Awaited<ReturnType<typeof createOrgScopedAdmin>>) {
  const { data: org } = await scoped.from('organizations').select('plan').eq('id', scoped.org_id).single()
  const plan = (org?.plan ?? 'basic') as OrgPlan
  const limits = getPlanLimits(plan)

  const { count } = await scoped.from('services')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', scoped.org_id)
    .eq('is_active', true)

  if ((count ?? 0) >= limits.maxServices) {
    return {
      allowed: false as const,
      error: `Límite alcanzado: ${limits.maxServices} servicios en plan ${PLAN_DISPLAY_NAMES[plan]}. Actualizá tu plan para agregar más.`,
    }
  }
  return { allowed: true as const }
}

export async function createServiceAction(input: {
  name: string
  price: number
  duration_minutes?: number | null
  branch_id?: string | null
  availability?: string
  default_commission_pct?: number
  barber_overrides?: { staff_id: string; commission_pct: number }[]
}) {
  const scoped = await createOrgScopedAdmin()

  const check = await checkServiceLimit(scoped)
  if (!check.allowed) return { error: check.error }

  const { data: inserted, error } = await scoped.from('services').insert({
    org_id: scoped.org_id,
    name: input.name,
    price: input.price,
    duration_minutes: input.duration_minutes ?? null,
    branch_id: input.branch_id || null,
    availability: input.availability || 'both',
    default_commission_pct: input.default_commission_pct ?? 0,
  }).select('id').single()

  if (error) {
    console.error('createService error:', error)
    return { error: 'No se pudo crear el registro' }
  }

  // Insert per-barber commission overrides
  if (input.barber_overrides && input.barber_overrides.length > 0) {
    const rows = input.barber_overrides.map((o) => ({
      org_id: scoped.org_id,
      staff_id: o.staff_id,
      service_id: inserted.id,
      commission_pct: o.commission_pct,
    }))
    await scoped.from('staff_service_commissions').insert(rows)
  }

  revalidatePath('/dashboard/servicios')
  return { success: true, serviceId: inserted.id }
}

export async function updateServiceAction(serviceId: string, input: {
  name?: string
  price?: number
  duration_minutes?: number | null
  branch_id?: string | null
  availability?: string
  default_commission_pct?: number
  is_active?: boolean
  barber_overrides?: { staff_id: string; commission_pct: number }[]
}) {
  const scoped = await createOrgScopedAdmin()

  const updateData: Record<string, unknown> = {}
  if (input.name !== undefined) updateData.name = input.name
  if (input.price !== undefined) updateData.price = input.price
  if (input.duration_minutes !== undefined) updateData.duration_minutes = input.duration_minutes
  if (input.branch_id !== undefined) updateData.branch_id = input.branch_id || null
  if (input.availability !== undefined) updateData.availability = input.availability
  if (input.default_commission_pct !== undefined) updateData.default_commission_pct = input.default_commission_pct
  if (input.is_active !== undefined) updateData.is_active = input.is_active

  const { error } = await scoped.from('services').update(updateData).eq('id', serviceId).eq('org_id', scoped.org_id)

  if (error) {
    console.error('updateService error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  // Update commission overrides if provided
  if (input.barber_overrides) {
    await scoped.from('staff_service_commissions').delete().eq('service_id', serviceId).eq('org_id', scoped.org_id)
    if (input.barber_overrides.length > 0) {
      const rows = input.barber_overrides.map((o) => ({
        org_id: scoped.org_id,
        staff_id: o.staff_id,
        service_id: serviceId,
        commission_pct: o.commission_pct,
      }))
      await scoped.from('staff_service_commissions').insert(rows)
    }
  }

  revalidatePath('/dashboard/servicios')
  return { success: true }
}
