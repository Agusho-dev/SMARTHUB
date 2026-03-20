'use server'

import { createClient } from '@/lib/supabase/server'
import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { revalidatePath } from 'next/cache'
import type { StaffStatus } from '@/lib/types/database'

export async function toggleBarberStatus(staffId: string) {
  return { error: 'El estado de los barberos ahora se gestiona mediante el sistema de descansos.' }
}

export async function deactivateBarber(staffId: string) {
  const scoped = await createOrgScopedAdmin()

  const { error: updateError } = await scoped.from('staff')
    .update({ is_active: false })
    .eq('id', staffId)
    .eq('org_id', scoped.org_id)

  if (updateError) {
    console.error('deactivateBarber error:', updateError)
    return { error: 'No se pudo actualizar el registro' }
  }

  const { data: waitingEntries, error: queueError } = await scoped.from('queue_entries')
    .select('id')
    .eq('org_id', scoped.org_id)
    .eq('barber_id', staffId)
    .eq('status', 'waiting')
    .eq('is_break', false)

  if (queueError) {
    console.error('deactivateBarber queueFetch error:', queueError)
    return { error: 'Ocurrió un error. Intentá de nuevo.' }
  }

  const reassignedCount = waitingEntries?.length ?? 0

  if (reassignedCount > 0) {
    const ids = waitingEntries!.map((e) => e.id)
    const { error: reassignError } = await scoped.from('queue_entries')
      .update({ barber_id: null, is_dynamic: true })
      .in('id', ids)
      .eq('org_id', scoped.org_id)

    if (reassignError) {
      console.error('deactivateBarber reassign error:', reassignError)
      return { error: 'Ocurrió un error. Intentá de nuevo.' }
    }
  }

  // Cancel any break-related ghost entries for the deactivated barber
  await scoped.from('queue_entries')
    .update({ status: 'cancelled' })
    .eq('barber_id', staffId)
    .eq('is_break', true)
    .in('status', ['waiting', 'in_progress'])
    .eq('org_id', scoped.org_id)

  revalidatePath('/barbero/cola')
  revalidatePath('/dashboard/cola')
  revalidatePath('/dashboard/barberos')
  revalidatePath('/checkin')
  return { success: true, reassignedCount }
}

export async function activateBarber(staffId: string) {
  const scoped = await createOrgScopedAdmin()

  const { error } = await scoped.from('staff')
    .update({ is_active: true })
    .eq('id', staffId)
    .eq('org_id', scoped.org_id)

  if (error) {
    console.error('activateBarber error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  revalidatePath('/barbero/cola')
  revalidatePath('/dashboard/cola')
  revalidatePath('/dashboard/barberos')
  revalidatePath('/checkin')
  return { success: true }
}

export async function toggleBarberVisibility(staffId: string) {
  const scoped = await createOrgScopedAdmin()

  const { data: staff, error: fetchError } = await scoped.from('staff')
    .select('hidden_from_checkin')
    .eq('org_id', scoped.org_id)
    .eq('id', staffId)
    .single()

  if (fetchError || !staff) {
    return { error: 'Error al obtener el estado del barbero.' }
  }

  const newValue = !staff.hidden_from_checkin

  const { error } = await scoped.from('staff')
    .update({ hidden_from_checkin: newValue })
    .eq('id', staffId)
    .eq('org_id', scoped.org_id)

  if (error) {
    console.error('toggleBarberVisibility error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  revalidatePath('/barbero/cola')
  revalidatePath('/dashboard/cola')
  revalidatePath('/checkin')
  return { success: true, hidden: newValue }
}

export async function fetchBarberDayStats(staffId: string, branchId: string) {
  const supabase = await createClient()

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayISO = today.toISOString()

  const { data: visits } = await supabase
    .from('visits')
    .select('amount')
    .eq('barber_id', staffId)
    .eq('branch_id', branchId)
    .gte('completed_at', todayISO)

  const servicesCount = visits?.length ?? 0
  const revenue = visits?.reduce((sum, v) => sum + Number(v.amount), 0) ?? 0

  return { servicesCount, revenue }
}

export async function manageStaffAccess(
  staffId: string,
  email: string,
  password?: string
) {
  const scoped = await createOrgScopedAdmin()

  // 1. Get the current staff to check if they already have an auth_user_id
  const { data: staff, error: fetchError } = await scoped.from('staff')
    .select('auth_user_id')
    .eq('org_id', scoped.org_id)
    .eq('id', staffId)
    .single()

  if (fetchError || !staff) {
    return { error: 'Error al buscar el barbero/staff' }
  }

  // 2. We need to check if we are creating a new user or updating an existing one
  if (staff.auth_user_id) {
    // UPDATING EXISTING USER
    const updatePayload: { email: string; password?: string } = { email }
    if (password) {
      updatePayload.password = password
    }

    const { error: updateAuthError } = await scoped.client.auth.admin.updateUserById(
      staff.auth_user_id,
      updatePayload
    )

    if (updateAuthError) {
      if (updateAuthError.message.includes('already registered')) {
        return { error: 'El email ya está en uso por otra cuenta.' }
      }
      console.error('manageStaffAccess updateAuth error:', updateAuthError)
      return { error: 'Ocurrió un error. Intentá de nuevo.' }
    }

    // Also update the email in the staff table just in case it differs
    await scoped.from('staff').update({ email }).eq('id', staffId).eq('org_id', scoped.org_id)

  } else {
    // CREATING NEW USER
    if (!password) {
      return { error: 'La contraseña es obligatoria para crear un nuevo usuario.' }
    }

    const { data: newUser, error: createAuthError } = await scoped.client.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (createAuthError) {
      if (createAuthError.message.includes('already registered')) {
        return { error: 'El email ya está en uso por otra cuenta.' }
      }
      console.error('manageStaffAccess createAuth error:', createAuthError)
      return { error: 'Ocurrió un error. Intentá de nuevo.' }
    }

    if (newUser?.user?.id) {
      // Link the new auth user to the staff profile
      const { error: linkError } = await scoped.from('staff')
        .update({
          auth_user_id: newUser.user.id,
          email: email // explicitly update email in staff table too
        })
        .eq('id', staffId)
        .eq('org_id', scoped.org_id)

      if (linkError) {
        // Rollback auth user creation if we couldn't link it
        await scoped.client.auth.admin.deleteUser(newUser.user.id)
        return { error: 'Error al vincular el acceso con el perfil del staff.' }
      }
    }
  }

  revalidatePath('/dashboard/equipo')

  return { success: true }
}

export async function updateBarberAvatar(staffId: string, avatarUrl: string) {
  const scoped = await createOrgScopedAdmin()

  const { error } = await scoped.from('staff')
    .update({ avatar_url: avatarUrl })
    .eq('id', staffId)
    .eq('org_id', scoped.org_id)

  if (error) {
    console.error('updateBarberAvatar error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }

  revalidatePath('/dashboard/barberos')
  return { success: true }
}
