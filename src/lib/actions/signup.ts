'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

interface SignupState {
  error?: string
  success?: boolean
}

export async function signupWithOrg(
  _prevState: SignupState | null,
  formData: FormData
): Promise<SignupState> {
  const orgName = (formData.get('org_name') as string)?.trim()
  const slug = (formData.get('slug') as string)?.trim().toLowerCase()
  const vertical = (formData.get('vertical') as string) || 'barbershop'
  const ownerName = (formData.get('owner_name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const password = formData.get('password') as string
  const timezone = (formData.get('timezone') as string) || Intl.DateTimeFormat().resolvedOptions().timeZone

  if (!orgName || !slug || !ownerName || !email || !password) {
    return { error: 'Todos los campos son obligatorios.' }
  }

  if (slug.length < 3 || !/^[a-z0-9-]+$/.test(slug)) {
    return { error: 'El slug debe tener al menos 3 caracteres y solo letras minúsculas, números y guiones.' }
  }

  if (password.length < 6) {
    return { error: 'La contraseña debe tener al menos 6 caracteres.' }
  }

  const supabase = createAdminClient()

  // Check slug uniqueness
  const { data: existing } = await supabase
    .from('organizations')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()

  if (existing) {
    return { error: 'Este slug ya está en uso. Elegí otro.' }
  }

  // 1. Create auth user
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authError) {
    if (authError.message.includes('already registered')) {
      return { error: 'Este email ya está registrado.' }
    }
    return { error: `Error al crear cuenta: ${authError.message}` }
  }

  const userId = authUser.user.id

  // 2. Create organization
  const trialEnds = new Date()
  trialEnds.setDate(trialEnds.getDate() + 14)

  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .insert({
      name: orgName,
      slug,
      vertical,
      owner_user_id: userId,
      plan: 'basic',
      status: 'trial',
      trial_ends_at: trialEnds.toISOString(),
      timezone,
      locale: 'es',
      currency: 'ARS',
    })
    .select('id')
    .single()

  if (orgError || !org) {
    // Rollback auth user
    await supabase.auth.admin.deleteUser(userId)
    return { error: 'Error al crear la organización: ' + (orgError?.message || 'desconocido') }
  }

  // 3. Create org_settings with defaults
  await supabase.from('org_settings').insert({
    org_id: org.id,
  })

  // 4. Create org_member (owner)
  await supabase.from('org_members').insert({
    org_id: org.id,
    user_id: userId,
    org_role: 'owner',
    status: 'active',
  })

  // 5. Create staff record for the owner
  const { error: staffError } = await supabase.from('staff').insert({
    org_id: org.id,
    auth_user_id: userId,
    full_name: ownerName,
    email,
    role: 'owner',
    is_active: true,
    commission_pct: 0,
  })

  if (staffError) {
    // Non-critical — owner can fix later
    console.error('Error creating staff record:', staffError)
  }

  // 6. Sign in the new user via a server-side session
  // We use the admin client to generate the session, but the user needs
  // to be signed in on the client side. We'll redirect to a login-and-redirect flow.
  // For now, store the org_id in a cookie so onboarding can pick it up.
  const cookieStore = await cookies()
  cookieStore.set('onboarding_org', JSON.stringify({
    org_id: org.id,
    org_slug: slug,
    owner_name: ownerName,
  }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60, // 1 hour
    path: '/',
  })

  redirect('/onboard')
}

export async function checkSlugAvailability(slug: string): Promise<boolean> {
  if (!slug || slug.length < 3 || !/^[a-z0-9-]+$/.test(slug)) return false
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('organizations')
    .select('id')
    .eq('slug', slug)
    .maybeSingle()
  return !data
}
