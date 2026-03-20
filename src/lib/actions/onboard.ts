'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

interface OnboardContext {
  org_id: string
  org_slug: string
  owner_name: string
}

async function getOnboardContext(): Promise<OnboardContext | null> {
  const cookieStore = await cookies()
  const cookie = cookieStore.get('onboarding_org')
  if (!cookie) return null
  try {
    return JSON.parse(cookie.value)
  } catch {
    return null
  }
}

export async function getOnboardOrg() {
  return getOnboardContext()
}

export async function createBranch(
  _prevState: { error?: string } | null,
  formData: FormData
) {
  const ctx = await getOnboardContext()
  if (!ctx) return { error: 'Sesión de onboarding expirada. Volvé a registrarte.' }

  const name = (formData.get('name') as string)?.trim()
  const address = (formData.get('address') as string)?.trim() || null
  const phone = (formData.get('phone') as string)?.trim() || null
  const openTime = (formData.get('open_time') as string) || '09:00'
  const closeTime = (formData.get('close_time') as string) || '20:00'

  if (!name) {
    return { error: 'El nombre de la sucursal es obligatorio.' }
  }

  const supabase = createAdminClient()

  const { data: branch, error } = await supabase
    .from('branches')
    .insert({
      org_id: ctx.org_id,
      name,
      address,
      phone,
      open_time: openTime,
      close_time: closeTime,
    })
    .select('id')
    .single()

  if (error) {
    console.error('onboard createBranch error:', error)
    return { error: 'No se pudo crear el registro' }
  }

  // Link the owner's staff record to this branch
  await supabase
    .from('staff')
    .update({ branch_id: branch.id })
    .eq('org_id', ctx.org_id)
    .is('branch_id', null)

  return { success: true, branchId: branch.id }
}

export async function inviteStaff(
  _prevState: { error?: string } | null,
  formData: FormData
) {
  const ctx = await getOnboardContext()
  if (!ctx) return { error: 'Sesión de onboarding expirada.' }

  const names = formData.getAll('staff_name') as string[]
  const roles = formData.getAll('staff_role') as string[]

  const supabase = createAdminClient()

  // Get the first branch for this org
  const { data: branch } = await supabase
    .from('branches')
    .select('id')
    .eq('org_id', ctx.org_id)
    .limit(1)
    .single()

  if (!branch) {
    return { error: 'Primero debés crear una sucursal.' }
  }

  const staffToInsert = names
    .map((name, i) => ({
      org_id: ctx.org_id,
      branch_id: branch.id,
      full_name: name.trim(),
      role: (roles[i] || 'barber') as 'barber' | 'admin' | 'receptionist',
      is_active: true,
      commission_pct: 50,
    }))
    .filter((s) => s.full_name.length > 0)

  if (staffToInsert.length === 0) {
    return { success: true, count: 0 }
  }

  const { error } = await supabase.from('staff').insert(staffToInsert)

  if (error) {
    console.error('onboard inviteStaff error:', error)
    return { error: 'No se pudo crear el registro' }
  }

  return { success: true, count: staffToInsert.length }
}

export async function completeOnboarding() {
  const ctx = await getOnboardContext()
  if (!ctx) redirect('/login')

  // Clean up onboarding cookie
  const cookieStore = await cookies()
  cookieStore.delete('onboarding_org')

  // Redirect to login so the owner signs in with their email/password
  redirect('/login')
}
