import { createClient } from '@/lib/supabase/server'
import { fetchFinancialData } from '@/lib/actions/finances'
import { FinanzasTabsClient } from './finanzas-tabs-client'
import { getOrgIdFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Finanzas',
}

export default async function FinanzasPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  // Get user permissions
  const { data: { user: authUser } } = await supabase.auth.getUser()

  let isOwnerOrAdmin = false
  let roleData = null

  if (authUser) {
    const { data: currentStaff } = await supabase
      .from('staff')
      .select('role, role_id')
      .eq('org_id', orgId)
      .eq('auth_user_id', authUser.id)
      .eq('is_active', true)
      .single()

    isOwnerOrAdmin = ['owner', 'admin'].includes(currentStaff?.role || '')
    if (currentStaff?.role_id) {
      const { data: role } = await supabase
        .from('roles')
        .select('permissions')
        .eq('org_id', orgId)
        .eq('id', currentStaff.role_id)
        .single()
      roleData = role
    }
  }

  const { getEffectivePermissions } = await import('@/lib/permissions')
  const userPermissions = getEffectivePermissions(
    roleData?.permissions as Record<string, boolean> | undefined,
    isOwnerOrAdmin
  )

  const financialData = await fetchFinancialData(6)

  const [{ data: branches }, { data: accounts }, { data: barbersRaw }, { data: payments }, { data: expenseTickets }] =
    await Promise.all([
      supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
      supabase
        .from('payment_accounts')
        .select('*, branch:branches(name)')
        .eq('org_id', orgId)
        .order('name'),
      supabase
        .from('staff')
        .select('id, full_name, commission_pct, branch_id, salary_configs(*)')
        .eq('org_id', orgId)
        .eq('role', 'barber')
        .eq('is_active', true)
        .order('full_name'),
      supabase
        .from('salary_payments')
        .select('*, staff:staff(id, full_name, branch_id)')
        .eq('org_id', orgId)
        .order('period_start', { ascending: false })
        .limit(100),
      supabase
        .from('expense_tickets')
        .select('*, created_by_staff:created_by(full_name), payment_account:payment_accounts(name, alias_or_cbu)')
        .eq('org_id', orgId)
        .order('expense_date', { ascending: false })
        .limit(100),
    ])

  return (
    <FinanzasTabsClient
      initialData={financialData}
      branches={branches ?? []}
      accounts={accounts ?? []}
      barbers={barbersRaw ?? []}
      payments={payments ?? []}
      expenseTickets={expenseTickets ?? []}
      permissions={userPermissions}
    />
  )
}
