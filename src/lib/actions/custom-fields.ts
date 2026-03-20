'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { CustomFieldEntityType, CustomFieldType } from '@/lib/types/database'
import { getServerOrgId } from '@/lib/actions/helpers'

export async function getCustomFieldDefinitions(entityType?: CustomFieldEntityType) {
  const supabase = await createClient()
  const orgId = await getServerOrgId()
  if (!orgId) return { data: [], error: 'No org' }

  let query = supabase
    .from('custom_field_definitions')
    .select('*')
    .eq('org_id', orgId)
    .eq('is_active', true)
    .order('sort_order')

  if (entityType) {
    query = query.eq('entity_type', entityType)
  }

  const { data, error } = await query
  return { data: data ?? [], error }
}

export async function upsertCustomFieldDefinition(formData: FormData) {
  const supabase = await createClient()
  const orgId = await getServerOrgId()
  if (!orgId) return { error: 'Sin contexto de organización' }

  const id = formData.get('id') as string | null
  const entityType = formData.get('entity_type') as CustomFieldEntityType
  const fieldLabel = (formData.get('field_label') as string).trim()
  const fieldType = formData.get('field_type') as CustomFieldType
  const isRequired = formData.get('is_required') === 'true'
  const sortOrder = parseInt(formData.get('sort_order') as string) || 0
  const optionsRaw = (formData.get('options') as string)?.trim()

  if (!entityType || !fieldLabel || !fieldType) {
    return { error: 'Datos incompletos' }
  }

  // Auto-generate field_key from label
  const fieldKey = fieldLabel
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')

  let options: string[] | null = null
  if (fieldType === 'select' && optionsRaw) {
    options = optionsRaw.split(',').map(o => o.trim()).filter(Boolean)
    if (options.length === 0) return { error: 'El tipo "select" requiere al menos una opción' }
  }

  const payload = {
    entity_type: entityType,
    field_key: fieldKey,
    field_label: fieldLabel,
    field_type: fieldType,
    options,
    is_required: isRequired,
    sort_order: sortOrder,
  }

  if (id) {
    const { error } = await supabase
      .from('custom_field_definitions')
      .update(payload)
      .eq('id', id)
    if (error) {
      console.error('updateCustomFieldDefinition error:', error)
      return { error: 'No se pudo actualizar el campo' }
    }
  } else {
    const { error } = await supabase
      .from('custom_field_definitions')
      .insert({ ...payload, org_id: orgId })
    if (error) {
      console.error('insertCustomFieldDefinition error:', error)
      return { error: 'No se pudo crear el campo' }
    }
  }

  revalidatePath('/dashboard/configuracion')
  return { success: true }
}

export async function toggleCustomFieldDefinition(id: string, isActive: boolean) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('custom_field_definitions')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) {
    console.error('toggleCustomFieldDefinition error:', error)
    return { error: 'No se pudo actualizar el campo' }
  }
  revalidatePath('/dashboard/configuracion')
  return { success: true }
}

export async function deleteCustomFieldDefinition(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('custom_field_definitions').delete().eq('id', id)
  if (error) {
    console.error('deleteCustomFieldDefinition error:', error)
    return { error: 'No se pudo eliminar el campo' }
  }
  revalidatePath('/dashboard/configuracion')
  return { success: true }
}

export async function getCustomFieldValues(entityId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('custom_field_values')
    .select('*, field_definition:field_definition_id(*)')
    .eq('entity_id', entityId)
  return { data: data ?? [], error }
}

export async function saveCustomFieldValues(entityId: string, values: Record<string, unknown>) {
  const supabase = await createClient()
  const orgId = await getServerOrgId()
  if (!orgId) return { error: 'Sin contexto de organización' }

  // Upsert each value
  const entries = Object.entries(values)
  for (const [fieldDefinitionId, value] of entries) {
    const { error } = await supabase
      .from('custom_field_values')
      .upsert(
        {
          org_id: orgId,
          field_definition_id: fieldDefinitionId,
          entity_id: entityId,
          value,
        },
        { onConflict: 'field_definition_id,entity_id' }
      )
    if (error) {
      console.error('saveCustomFieldValue error:', error)
      return { error: 'No se pudieron guardar los campos' }
    }
  }

  return { success: true }
}
