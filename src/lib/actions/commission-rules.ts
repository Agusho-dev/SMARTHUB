'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { CommissionType } from '@/lib/types/database'
import { getServerOrgId } from '@/lib/actions/helpers'

export async function getCommissionRules(branchId?: string) {
  const supabase = await createClient()
  const orgId = await getServerOrgId()
  if (!orgId) return { data: [], error: 'No org' }

  let query = supabase
    .from('commission_rules')
    .select('*, staff:staff_id(id, full_name), service:service_id(id, name), branch:branch_id(id, name)')
    .eq('org_id', orgId)
    .order('priority')

  if (branchId) {
    query = query.or(`branch_id.eq.${branchId},branch_id.is.null`)
  }

  const { data, error } = await query
  return { data: data ?? [], error }
}

export async function upsertCommissionRule(formData: FormData) {
  const supabase = await createClient()
  const orgId = await getServerOrgId()
  if (!orgId) return { error: 'Sin contexto de organización' }

  const id = formData.get('id') as string | null
  const name = (formData.get('name') as string).trim()
  const priority = parseInt(formData.get('priority') as string)
  const staffId = (formData.get('staff_id') as string) || null
  const serviceId = (formData.get('service_id') as string) || null
  const branchId = (formData.get('branch_id') as string) || null
  const commissionType = formData.get('commission_type') as CommissionType
  const commissionValue = parseFloat(formData.get('commission_value') as string)
  const validFrom = (formData.get('valid_from') as string) || null
  const validUntil = (formData.get('valid_until') as string) || null

  if (!name || isNaN(priority) || isNaN(commissionValue)) {
    return { error: 'Datos incompletos' }
  }

  if (commissionType === 'percentage' && (commissionValue < 0 || commissionValue > 100)) {
    return { error: 'El porcentaje debe estar entre 0 y 100' }
  }

  if (commissionType === 'fixed_amount' && commissionValue < 0) {
    return { error: 'El monto fijo debe ser positivo' }
  }

  const payload = {
    name,
    priority,
    staff_id: staffId,
    service_id: serviceId,
    branch_id: branchId,
    commission_type: commissionType,
    commission_value: commissionValue,
    valid_from: validFrom,
    valid_until: validUntil,
  }

  if (id) {
    const { error } = await supabase
      .from('commission_rules')
      .update(payload)
      .eq('id', id)
    if (error) {
      console.error('updateCommissionRule error:', error)
      return { error: 'No se pudo actualizar la regla' }
    }
  } else {
    const { error } = await supabase
      .from('commission_rules')
      .insert({ ...payload, org_id: orgId })
    if (error) {
      console.error('insertCommissionRule error:', error)
      return { error: 'No se pudo crear la regla' }
    }
  }

  revalidatePath('/dashboard/comisiones')
  return { success: true }
}

export async function toggleCommissionRule(id: string, isActive: boolean) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('commission_rules')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    console.error('toggleCommissionRule error:', error)
    return { error: 'No se pudo actualizar la regla' }
  }
  revalidatePath('/dashboard/comisiones')
  return { success: true }
}

export async function deleteCommissionRule(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('commission_rules').delete().eq('id', id)
  if (error) {
    console.error('deleteCommissionRule error:', error)
    return { error: 'No se pudo eliminar la regla' }
  }
  revalidatePath('/dashboard/comisiones')
  return { success: true }
}
