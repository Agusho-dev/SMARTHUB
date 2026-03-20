'use server'

import { createAdminClient } from '@/lib/supabase/server'
import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

/**
 * Switch the current user's active org by updating their Supabase user metadata.
 * The org_id resolution chain checks user_metadata.active_org_id first,
 * falling back to the staff table lookup.
 */
export async function switchOrg(orgId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'No autenticado' }

  // Verify user actually belongs to this org
  const adminClient = createAdminClient()
  const { data: staff } = await adminClient
    .from('staff')
    .select('id')
    .eq('auth_user_id', user.id)
    .eq('org_id', orgId)
    .eq('is_active', true)
    .maybeSingle()

  if (!staff) return { error: 'No tenés acceso a esta organización' }

  // Store the active org in a cookie for fast server-side resolution
  const cookieStore = await cookies()
  cookieStore.set('active_org_id', orgId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days
    path: '/',
  })

  revalidatePath('/dashboard')
  return { success: true }
}
