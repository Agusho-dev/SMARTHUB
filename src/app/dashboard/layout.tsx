import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { ThemeProvider } from '@/components/theme-provider'
import { hasPermission } from '@/lib/permissions'
import type { WhiteLabelConfig } from '@/lib/types/database'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { title: 'SmartHub' }

  const { data: staff } = await supabase
    .from('staff')
    .select('org_id')
    .eq('auth_user_id', user.id)
    .eq('is_active', true)
    .single()

  if (!staff?.org_id) return { title: 'SmartHub' }

  const adminClient = createAdminClient()
  const [{ data: org }, { data: wl }] = await Promise.all([
    adminClient.from('organizations').select('name').eq('id', staff.org_id).single(),
    adminClient.from('white_label_config').select('app_name, favicon_url').eq('org_id', staff.org_id).maybeSingle(),
  ])

  const title = wl?.app_name || org?.name || 'SmartHub'
  const icons = wl?.favicon_url ? [{ url: wl.favicon_url }] : undefined

  return { title: { default: title, template: `%s | ${title}` }, icons }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !authUser) {
    redirect('/login')
  }

  const { data: staff, error: staffError } = await supabase
    .from('staff')
    .select('full_name, email, role, role_id, org_id')
    .eq('auth_user_id', authUser.id)
    .eq('is_active', true)
    .single()

  if (staffError || !staff) {
    console.error('Staff lookup failed:', { staffError, authUserId: authUser.id })
    redirect('/login')
  }

  // Check dashboard access: owner/admin always have access,
  // or staff with a custom role that has dashboard.access permission
  const isOwnerOrAdmin = ['owner', 'admin'].includes(staff.role)
  let userPermissions: Record<string, boolean> = {}

  if (isOwnerOrAdmin) {
    userPermissions = { 'dashboard.access': true } // We will expand this via helper if needed, but let's just use getEffectivePermissions
  }

  let roleData = null
  if (staff.role_id) {
    const { data: role } = await supabase
      .from('roles')
      .select('permissions')
      .eq('id', staff.role_id)
      .single()
    roleData = role
  }

  // Get effective permissions
  const { getEffectivePermissions } = await import('@/lib/permissions')
  userPermissions = getEffectivePermissions(
    roleData?.permissions as Record<string, boolean> | undefined,
    isOwnerOrAdmin
  )

  if (!userPermissions['dashboard.access']) {
    redirect('/login')
  }

  const { data: branches } = await supabase
    .from('branches')
    .select('*')
    .eq('org_id', staff.org_id)
    .eq('is_active', true)
    .order('name')

  // Fetch all orgs this user belongs to (for org switcher)
  const adminClient = createAdminClient()
  const { data: userStaffRecords } = await adminClient
    .from('staff')
    .select('org_id')
    .eq('auth_user_id', authUser.id)
    .eq('is_active', true)

  const orgIds = [...new Set(userStaffRecords?.map((s) => s.org_id).filter(Boolean) ?? [])]

  let userOrgs: { id: string; name: string; slug: string }[] = []
  if (orgIds.length > 0) {
    const { data: orgs } = await adminClient
      .from('organizations')
      .select('id, name, slug')
      .in('id', orgIds)
      .order('name')
    userOrgs = orgs ?? []
  }

  // Fetch current org for trial info + white-label config
  let trialDaysRemaining: number | null = null
  let whiteLabelConfig: WhiteLabelConfig | null = null
  let orgName: string | null = null
  let orgPlan: import('@/lib/types/database').OrgPlan = 'basic'
  if (staff.org_id) {
    const [{ data: org }, { data: wlConfig }] = await Promise.all([
      adminClient
        .from('organizations')
        .select('name, status, trial_ends_at, plan')
        .eq('id', staff.org_id)
        .single(),
      adminClient
        .from('white_label_config')
        .select('*')
        .eq('org_id', staff.org_id)
        .maybeSingle(),
    ])
    if (org?.status === 'trial' && org.trial_ends_at) {
      const ends = new Date(org.trial_ends_at)
      trialDaysRemaining = Math.max(0, Math.ceil((ends.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    }
    orgName = org?.name ?? null
    orgPlan = (org?.plan as import('@/lib/types/database').OrgPlan) ?? 'basic'
    whiteLabelConfig = wlConfig
  }

  // Check if user is super-admin (owner of first org)
  const { data: firstOrg } = await adminClient
    .from('organizations')
    .select('owner_user_id')
    .order('created_at', { ascending: true })
    .limit(1)
    .single()
  const isSuperAdmin = firstOrg?.owner_user_id === authUser.id

  return (
    <>
      <ThemeProvider config={whiteLabelConfig} />
      <DashboardShell
        user={{ full_name: staff.full_name, email: staff.email, role: staff.role }}
        branches={branches ?? []}
        permissions={userPermissions}
        orgs={userOrgs}
        currentOrgId={staff.org_id}
        trialDaysRemaining={trialDaysRemaining}
        whiteLabelConfig={whiteLabelConfig}
        orgPlan={orgPlan}
        isSuperAdmin={isSuperAdmin}
      >
        {children}
      </DashboardShell>
    </>
  )
}
