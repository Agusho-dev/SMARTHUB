import { cache } from 'react'
import { createAdminClient } from '@/lib/supabase/server'

export interface OrgContext {
  orgId: string
  orgSlug: string
  orgName: string
  vertical: string
  plan: string
  timezone: string
  locale: string
  currency: string
}

/**
 * Resolves organization context from the [org] path parameter.
 * Cached per-request via React cache().
 */
export const resolveOrgFromSlug = cache(async (slug: string): Promise<OrgContext | null> => {
  const supabase = createAdminClient()

  const { data: org, error } = await supabase
    .from('organizations')
    .select('id, slug, name, vertical, plan, timezone, locale, currency')
    .eq('slug', slug)
    .eq('status', 'active')
    .single()

  if (error || !org) return null

  return {
    orgId: org.id,
    orgSlug: org.slug,
    orgName: org.name,
    vertical: org.vertical,
    plan: org.plan,
    timezone: org.timezone,
    locale: org.locale,
    currency: org.currency,
  }
})

/**
 * Gets org_id from the current authenticated user's staff record.
 * Used in server actions where the org slug is not in the URL.
 */
export const getOrgIdFromUser = cache(async (): Promise<string | null> => {
  const supabase = createAdminClient()

  // Get current user from auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: staff } = await supabase
    .from('staff')
    .select('org_id')
    .eq('auth_user_id', user.id)
    .not('org_id', 'is', null)
    .limit(1)
    .single()

  return staff?.org_id ?? null
})

/**
 * Gets the full org context from the current authenticated user.
 */
export const getOrgFromUser = cache(async (): Promise<OrgContext | null> => {
  const orgId = await getOrgIdFromUser()
  if (!orgId) return null

  const supabase = createAdminClient()
  const { data: org } = await supabase
    .from('organizations')
    .select('id, slug, name, vertical, plan, timezone, locale, currency')
    .eq('id', orgId)
    .single()

  if (!org) return null

  return {
    orgId: org.id,
    orgSlug: org.slug,
    orgName: org.name,
    vertical: org.vertical,
    plan: org.plan,
    timezone: org.timezone,
    locale: org.locale,
    currency: org.currency,
  }
})
