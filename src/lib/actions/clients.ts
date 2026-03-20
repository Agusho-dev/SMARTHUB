'use server'

import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { revalidatePath } from 'next/cache'

export async function updateClientNotes(
  clientId: string,
  notes: string | null,
  instagram: string | null
) {
  const scoped = await createOrgScopedAdmin()

  const { error } = await scoped.from('clients')
    .update({
      notes: notes || null,
      instagram: instagram || null
    })
    .eq('id', clientId)
    .eq('org_id', scoped.org_id)

  if (error) {
    return { error: 'Error al guardar notas' }
  }

  revalidatePath('/dashboard/clientes')
  return { success: true }
}
