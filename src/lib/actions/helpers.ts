'use server'

import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/server'
import { verifyCookie } from '@/lib/cookie-signing'

/**
 * Gets org_id from the current request context.
 * Checks barber_session cookie first (PIN login), then Supabase Auth (email login).
 * Returns null if no authenticated session found.
 */
export async function getServerOrgId(): Promise<string | null> {
  const cookieStore = await cookies()

  // 1. Check barber session cookie (PIN-based auth) — verify HMAC signature
  const sessionCookie = cookieStore.get('barber_session')
  if (sessionCookie) {
    try {
      const verified = verifyCookie(sessionCookie.value)
      if (verified) {
        const parsed = JSON.parse(verified)
        if (parsed.org_id && parsed.staff_id) {
          // Validate org_id matches the staff record in DB
          const db = createAdminClient()
          const { data: staff } = await db
            .from('staff')
            .select('org_id')
            .eq('id', parsed.staff_id)
            .eq('is_active', true)
            .single()
          if (staff?.org_id && staff.org_id === parsed.org_id) return staff.org_id
        }
      }
    } catch {
      // Invalid cookie, fall through
    }
  }

  // 2. Check active_org_id cookie (org switcher)
  const activeOrgCookie = cookieStore.get('active_org_id')

  // 3. Check Supabase Auth session (email-based auth)
  const supabase = createAdminClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // If active_org_id cookie is set, verify user belongs to that org
  if (activeOrgCookie?.value) {
    const { data: staff } = await supabase
      .from('staff')
      .select('org_id')
      .eq('auth_user_id', user.id)
      .eq('org_id', activeOrgCookie.value)
      .eq('is_active', true)
      .maybeSingle()
    if (staff) return staff.org_id
  }

  // 4. Fallback: first org from staff table
  const { data: staff } = await supabase
    .from('staff')
    .select('org_id')
    .eq('auth_user_id', user.id)
    .not('org_id', 'is', null)
    .limit(1)
    .single()

  return staff?.org_id ?? null
}

/**
 * Gets org_id or throws. Use in server actions that require authentication.
 */
export async function requireOrgId(): Promise<string> {
  const orgId = await getServerOrgId()
  if (!orgId) throw new Error('No organization context found')
  return orgId
}

/**
 * Creates an org-scoped admin client.
 * Returns the raw Supabase admin client + org_id for full type inference.
 *
 * Usage:
 *   const scoped = await createOrgScopedAdmin()
 *   // Reads: chain .eq('org_id', scoped.org_id)
 *   const { data } = await scoped.from('staff').select('*').eq('org_id', scoped.org_id)
 *   // Inserts: include org_id in payload
 *   await scoped.from('visits').insert({ ..., org_id: scoped.org_id })
 *   // Auth/storage: use scoped.client
 *   scoped.client.auth.admin.createUser(...)
 */
export async function createOrgScopedAdmin() {
  const org_id = await requireOrgId()
  const db = createAdminClient()
  return Object.assign(db, { org_id, client: db })
}

/**
 * Creates an org-scoped admin client with a specific org_id.
 */
export async function createOrgScopedAdminFor(orgId: string) {
  const db = createAdminClient()
  return Object.assign(db, { org_id: orgId, client: db })
}
