'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { signCookie, verifyCookie } from '@/lib/cookie-signing'
import { checkRateLimit, resetRateLimit } from '@/lib/rate-limit'

export async function loginWithEmail(
  _prevState: { error?: string; success?: boolean } | null,
  formData: FormData
) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  // Rate limit: 5 attempts per email per 15 minutes
  const rl = checkRateLimit(`email-login:${email}`, 5, 15 * 60 * 1000)
  if (rl.limited) {
    const minutes = Math.ceil(rl.retryAfterMs / 60000)
    return { error: `Demasiados intentos. Reintentá en ${minutes} minutos.` }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    // Don't leak specific auth errors — use generic message
    return { error: 'Credenciales incorrectas. Verificá tu email y contraseña.' }
  }

  resetRateLimit(`email-login:${email}`)
  return { success: true }
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  const cookieStore = await cookies()
  cookieStore.delete('barber_session')
  redirect('/login')
}

export async function loginWithPin(formData: FormData) {
  const supabase = await createClient()
  const staffId = formData.get('staff_id') as string
  const pin = formData.get('pin') as string

  // Rate limit: 5 attempts per staff member per 15 minutes
  const rl = checkRateLimit(`pin:${staffId}`, 5, 15 * 60 * 1000)
  if (rl.limited) {
    const minutes = Math.ceil(rl.retryAfterMs / 60000)
    return { error: `Demasiados intentos. Intentá de nuevo en ${minutes} minutos.` }
  }

  const { data: staff, error } = await supabase
    .from('staff')
    .select('id, pin, full_name, branch_id, role, role_id, org_id')
    .eq('id', staffId)
    .eq('is_active', true)
    .single()

  if (error || !staff || staff.pin !== pin) {
    return { error: 'PIN incorrecto' }
  }

  // Successful PIN — reset rate limit
  resetRateLimit(`pin:${staffId}`)

  const adminSupabase = createAdminClient()

  const { count: faceCount } = await adminSupabase
    .from('staff_face_descriptors')
    .select('*', { count: 'exact', head: true })
    .eq('staff_id', staff.id)

  if (faceCount === null || faceCount === 0) {
    return {
      error: 'Es tu primera vez. Registrá tu rostro en la tablet de check-in antes de ingresar.',
      needsFaceRegistration: true,
    }
  }

  const eighteenHoursAgo = new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()

  const { data: lastLog } = await adminSupabase
    .from('attendance_logs')
    .select('action_type')
    .eq('staff_id', staff.id)
    .gte('recorded_at', eighteenHoursAgo)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!lastLog || lastLog.action_type !== 'clock_in') {
    return {
      error: 'No hiciste el check-in. Registrá tu entrada en la tablet de check-in.',
      needsClockIn: true,
    }
  }

  // Fetch permissions from custom role if exists
  let permissions: Record<string, boolean> = {}
  if (staff.role_id) {
    const { data: customRole } = await supabase
      .from('roles')
      .select('permissions')
      .eq('id', staff.role_id)
      .single()
    if (customRole) {
      permissions = customRole.permissions as Record<string, boolean>
    }
  }

  const cookieStore = await cookies()
  const session = JSON.stringify({
    staff_id: staff.id,
    full_name: staff.full_name,
    branch_id: staff.branch_id,
    role: staff.role,
    role_id: staff.role_id,
    org_id: staff.org_id,
    permissions,
  })

  cookieStore.set('barber_session', signCookie(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 14, // 14 hours
    path: '/',
  })

  redirect('/barbero/cola')
}

export async function getBarberSession() {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get('barber_session')
  if (!sessionCookie) return null

  let parsed: {
    staff_id: string
    full_name: string
    branch_id: string
    role: string
    role_id: string | null
    org_id: string | null
    permissions: Record<string, boolean>
  }

  try {
    // Verify HMAC signature before trusting cookie contents
    const verified = verifyCookie(sessionCookie.value)
    if (!verified) {
      // Tampered or unsigned cookie — reject
      cookieStore.delete('barber_session')
      return null
    }
    parsed = JSON.parse(verified)
  } catch {
    return null
  }

  const supabase = createAdminClient()

  const { data: staff } = await supabase
    .from('staff')
    .select('full_name, branch_id, role, role_id, org_id, is_active')
    .eq('id', parsed.staff_id)
    .single()

  if (!staff || !staff.is_active) return null

  // Verify barber still has an active clock-in
  const eighteenHoursAgo = new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
  const { data: lastLog } = await supabase
    .from('attendance_logs')
    .select('action_type')
    .eq('staff_id', parsed.staff_id)
    .gte('recorded_at', eighteenHoursAgo)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!lastLog || lastLog.action_type !== 'clock_in') {
    return null
  }

  let permissions: Record<string, boolean> = {}
  if (staff.role_id) {
    const { data: customRole } = await supabase
      .from('roles')
      .select('permissions')
      .eq('id', staff.role_id)
      .single()
    if (customRole) {
      permissions = customRole.permissions as Record<string, boolean>
    }
  }

  return {
    staff_id: parsed.staff_id,
    full_name: staff.full_name,
    branch_id: staff.branch_id,
    role: staff.role,
    role_id: staff.role_id,
    org_id: staff.org_id,
    permissions,
  }
}

export async function verifyBarberPin(staffId: string, pin: string) {
  // Rate limit: 5 attempts per staff member per 15 minutes
  const rl = checkRateLimit(`verify-pin:${staffId}`, 5, 15 * 60 * 1000)
  if (rl.limited) {
    const minutes = Math.ceil(rl.retryAfterMs / 60000)
    return { error: `Demasiados intentos. Intentá de nuevo en ${minutes} minutos.` }
  }

  const supabase = createAdminClient()

  const { data: staff, error } = await supabase
    .from('staff')
    .select('id, pin, full_name, branch_id, role, org_id')
    .eq('id', staffId)
    .eq('is_active', true)
    .single()

  if (error || !staff || staff.pin !== pin) {
    return { error: 'PIN incorrecto' }
  }

  resetRateLimit(`verify-pin:${staffId}`)
  return { success: true as const, staffId: staff.id, staffName: staff.full_name }
}

export async function logoutBarber() {
  const cookieStore = await cookies()
  cookieStore.delete('barber_session')
  redirect('/barbero/login')
}
