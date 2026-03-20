'use server'

import { createClient } from '@/lib/supabase/server'
import { getServerOrgId } from '@/lib/actions/helpers'
import { revalidatePath } from 'next/cache'

export async function getStaffSchedules(staffId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('staff_schedules')
    .select('*')
    .eq('staff_id', staffId)
    .order('day_of_week')
    .order('block_index')
  return { data: data ?? [], error }
}

export interface ScheduleBlock {
  start_time: string
  end_time: string
}

export async function saveScheduleBlocks(
  staffId: string,
  dayOfWeek: number,
  blocks: ScheduleBlock[]
) {
  const supabase = await createClient()

  const { error: delError } = await supabase
    .from('staff_schedules')
    .delete()
    .eq('staff_id', staffId)
    .eq('day_of_week', dayOfWeek)

  if (delError) {
    console.error('deleteScheduleBlocks error:', delError)
    return { error: 'No se pudo eliminar el registro' }
  }

  if (blocks.length > 0) {
    const org_id = await getServerOrgId()
    const rows = blocks.map((b, i) => ({
      staff_id: staffId,
      day_of_week: dayOfWeek,
      block_index: i,
      start_time: b.start_time,
      end_time: b.end_time,
      is_active: true,
      org_id,
    }))

    const { error: insError } = await supabase
      .from('staff_schedules')
      .insert(rows)

    if (insError) {
      console.error('insertScheduleBlocks error:', insError)
      return { error: 'No se pudo crear el registro' }
    }
  }

  revalidatePath('/dashboard/calendario')
  return { success: true }
}

/** @deprecated Use saveScheduleBlocks instead */
export async function upsertSchedule(staffId: string, dayOfWeek: number, startTime: string, endTime: string, isActive: boolean) {
  return saveScheduleBlocks(staffId, dayOfWeek, [{ start_time: startTime, end_time: endTime }])
}

export async function deleteSchedule(staffId: string, dayOfWeek: number) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('staff_schedules')
    .delete()
    .eq('staff_id', staffId)
    .eq('day_of_week', dayOfWeek)
  if (error) {
    console.error('deleteSchedule error:', error)
    return { error: 'No se pudo eliminar el registro' }
  }
  revalidatePath('/dashboard/calendario')
  return { success: true }
}

export async function getScheduleExceptions(staffId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('staff_schedule_exceptions')
    .select('*')
    .eq('staff_id', staffId)
    .gte('exception_date', new Date().toISOString().slice(0, 10))
    .order('exception_date')
  return { data: data ?? [], error }
}

export async function upsertException(staffId: string, exceptionDate: string, isAbsent: boolean, reason: string | null) {
  const supabase = await createClient()
  const org_id = await getServerOrgId()
  const { error } = await supabase
    .from('staff_schedule_exceptions')
    .upsert(
      { staff_id: staffId, exception_date: exceptionDate, is_absent: isAbsent, reason, org_id },
      { onConflict: 'staff_id,exception_date' }
    )
  if (error) {
    console.error('upsertException error:', error)
    return { error: 'No se pudo actualizar el registro' }
  }
  revalidatePath('/dashboard/calendario')
  return { success: true }
}

export async function deleteException(staffId: string, exceptionDate: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('staff_schedule_exceptions')
    .delete()
    .eq('staff_id', staffId)
    .eq('exception_date', exceptionDate)
  if (error) {
    console.error('deleteException error:', error)
    return { error: 'No se pudo eliminar el registro' }
  }
  revalidatePath('/dashboard/calendario')
  return { success: true }
}

export async function getAvailableBarbersToday(branchId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_available_barbers_today', { p_branch_id: branchId })
  return { data: data ?? [], error }
}

export async function getAllBarbersWithSchedules(branchId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('staff')
    .select('id, full_name, staff_schedules(*), staff_schedule_exceptions(*)')
    .eq('branch_id', branchId)
    .eq('role', 'barber')
    .eq('is_active', true)
    .order('full_name')
  return { data: data ?? [], error }
}
