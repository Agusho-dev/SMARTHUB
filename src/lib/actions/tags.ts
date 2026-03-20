'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getServerOrgId } from '@/lib/actions/helpers'

export async function getServiceTags() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('service_tags')
    .select('*')
    .eq('is_active', true)
    .order('name')
  return data ?? []
}

export async function upsertServiceTag(name: string, id?: string) {
  const supabase = await createClient()

  if (id) {
    const { error } = await supabase
      .from('service_tags')
      .update({ name })
      .eq('id', id)
    if (error) {
      console.error('updateServiceTag error:', error)
      return { error: 'No se pudo actualizar el registro' }
    }
  } else {
    const orgId = await getServerOrgId()
    const { error } = await supabase.from('service_tags').insert({ name, org_id: orgId })
    if (error) {
      console.error('insertServiceTag error:', error)
      return { error: 'No se pudo crear el registro' }
    }
  }

  revalidatePath('/dashboard/servicios')
  return { success: true }
}

export async function deleteServiceTag(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('service_tags').delete().eq('id', id)
  if (error) {
    console.error('deleteServiceTag error:', error)
    return { error: 'No se pudo eliminar el registro' }
  }
  revalidatePath('/dashboard/servicios')
  return { success: true }
}
