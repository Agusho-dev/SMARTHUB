'use server'

import { createOrgScopedAdmin } from '@/lib/actions/helpers'
import { createAdminClient } from '@/lib/supabase/server'
import type { WhiteLabelConfig } from '@/lib/types/database'

export async function getWhiteLabelConfig(): Promise<WhiteLabelConfig | null> {
  const scoped = await createOrgScopedAdmin()
  const { data } = await scoped
    .from('white_label_config')
    .select('*')
    .eq('org_id', scoped.org_id)
    .maybeSingle()
  return data
}

export async function getWhiteLabelConfigByOrgId(orgId: string): Promise<WhiteLabelConfig | null> {
  const db = createAdminClient()
  const { data } = await db
    .from('white_label_config')
    .select('*')
    .eq('org_id', orgId)
    .maybeSingle()
  return data
}

export async function getWhiteLabelConfigByDomain(domain: string): Promise<(WhiteLabelConfig & { org_slug: string }) | null> {
  const db = createAdminClient()
  const { data } = await db
    .from('white_label_config')
    .select('*, organizations!inner(slug)')
    .eq('custom_domain', domain)
    .maybeSingle()

  if (!data) return null

  const org = data.organizations as unknown as { slug: string }
  const { organizations: _, ...config } = data
  return { ...config, org_slug: org.slug } as WhiteLabelConfig & { org_slug: string }
}

export async function updateWhiteLabelConfig(updates: {
  logo_url?: string | null
  favicon_url?: string | null
  primary_color?: string
  secondary_color?: string
  accent_color?: string
  sidebar_color?: string | null
  custom_domain?: string | null
  app_name?: string | null
}): Promise<{ success: boolean; error?: string }> {
  const scoped = await createOrgScopedAdmin()

  // Validate hex colors
  const colorFields = ['primary_color', 'secondary_color', 'accent_color', 'sidebar_color'] as const
  for (const field of colorFields) {
    const value = updates[field]
    if (value && !/^#[0-9a-fA-F]{6}$/.test(value)) {
      return { success: false, error: `Color inválido para ${field}: ${value}` }
    }
  }

  // Validate custom domain uniqueness
  if (updates.custom_domain) {
    const { data: existing } = await scoped
      .from('white_label_config')
      .select('org_id')
      .eq('custom_domain', updates.custom_domain)
      .neq('org_id', scoped.org_id)
      .maybeSingle()
    if (existing) {
      return { success: false, error: 'Este dominio ya está en uso por otra organización' }
    }
  }

  const { error } = await scoped
    .from('white_label_config')
    .upsert({
      org_id: scoped.org_id,
      ...updates,
    }, { onConflict: 'org_id' })

  if (error) {
    console.error('updateWhiteLabelConfig error:', error)
    return { success: false, error: 'No se pudo actualizar el registro' }
  }
  return { success: true }
}
