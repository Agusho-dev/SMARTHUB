import { createClient, createAdminClient } from '@/lib/supabase/server'
import { getServerOrgId } from '@/lib/actions/helpers'
import { ConfiguracionClient } from './configuracion-client'

export default async function ConfiguracionPage() {
  const supabase = await createClient()
  const orgId = await getServerOrgId()

  const [{ data: appSettings }, { data: rewardsConfig }, { data: customFields }] = await Promise.all([
    supabase.from('app_settings').select('*').single(),
    supabase.from('rewards_config').select('*').eq('org_id', orgId),
    supabase.from('custom_field_definitions').select('*').eq('org_id', orgId).eq('is_active', true).order('sort_order'),
  ])

  let whiteLabelConfig = null
  let orgPlan = 'basic'
  if (orgId) {
    const adminClient = createAdminClient()
    const [{ data: wl }, { data: org }] = await Promise.all([
      adminClient.from('white_label_config').select('*').eq('org_id', orgId).maybeSingle(),
      adminClient.from('organizations').select('plan').eq('id', orgId).single(),
    ])
    whiteLabelConfig = wl
    orgPlan = org?.plan ?? 'basic'
  }

  return (
    <ConfiguracionClient
      appSettings={appSettings}
      rewardsConfig={rewardsConfig ?? []}
      whiteLabelConfig={whiteLabelConfig}
      orgPlan={orgPlan}
      customFields={customFields ?? []}
    />
  )
}
