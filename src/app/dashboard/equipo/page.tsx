import { createClient } from '@/lib/supabase/server'
import { getOrgIdFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { EquipoClient } from './equipo-client'
import type { Metadata } from 'next'
import type { Role } from '@/lib/types/database'

export const metadata: Metadata = {
    title: 'Equipo',
}

export default async function EquipoPage() {
    const supabase = await createClient()

    const now = new Date()
    const todayStr = now.toISOString().slice(0, 10)
    const tomorrowStr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        .toISOString()
        .slice(0, 10)

    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    const fromDate = startOfMonth.toISOString().slice(0, 10)

    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString()

    const today = new Date()
    const defaultPeriod = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`

    // Check if current user is owner
    const {
        data: { user: authUser },
    } = await supabase.auth.getUser()

    let isOwner = false
    let currentStaff = null
    if (authUser) {
        const { data: staffData } = await supabase
            .from('staff')
            .select('*')
            .eq('auth_user_id', authUser.id)
            .eq('is_active', true)
            .single()
        currentStaff = staffData
        isOwner = currentStaff?.role === 'owner'
    }

    const orgId = await getOrgIdFromUser()
    if (!orgId) redirect('/login')

    const [
        { data: barbers },
        { data: branches },
        { data: todayVisits },
        { data: breakConfigs },
        { data: incentiveRules },
        { data: incentiveAchievements },
        { data: disciplinaryRules },
        { data: disciplinaryEvents },
        { data: roles },
        { data: breakRequests },
        { data: activeBreakEntries },
        { data: breakOvertimeHistory },
        { data: serviceHistory },
    ] = await Promise.all([
        supabase.from('staff').select('*, branch:branches(*)').eq('org_id', orgId).order('full_name'),
        supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
        supabase
            .from('visits')
            .select('barber_id, amount')
            .eq('org_id', orgId)
            .gte('completed_at', todayStr)
            .lt('completed_at', tomorrowStr),
        supabase.from('break_configs').select('*').eq('org_id', orgId).order('name'),
        supabase.from('incentive_rules').select('*').eq('org_id', orgId).order('name'),
        supabase
            .from('incentive_achievements')
            .select('*, rule:incentive_rules(name)')
            .eq('org_id', orgId)
            .eq('period_label', defaultPeriod),
        supabase
            .from('disciplinary_rules')
            .select('*')
            .eq('org_id', orgId)
            .order('event_type')
            .order('occurrence_number'),
        supabase
            .from('disciplinary_events')
            .select('*, staff:staff(id, full_name, branch_id)')
            .eq('org_id', orgId)
            .gte('event_date', fromDate)
            .order('event_date', { ascending: false }),
        supabase
            .from('roles')
            .select('*, role_branch_scope(branch_id)')
            .eq('org_id', orgId)
            .order('name'),
        supabase
            .from('break_requests')
            .select('*, staff:staff_id(id, full_name), break_config:break_config_id(name, duration_minutes)')
            .eq('org_id', orgId)
            .in('status', ['pending', 'approved'])
            .order('requested_at', { ascending: true }),
        supabase
            .from('queue_entries')
            .select('id, barber_id, branch_id, started_at, break_request_id, barber:staff(id, full_name, branch_id), break_request:break_requests(id, branch_id, break_config:break_configs(name, duration_minutes))')
            .eq('org_id', orgId)
            .eq('is_break', true)
            .eq('status', 'in_progress'),
        supabase
            .from('break_requests')
            .select('*, staff:staff_id(id, full_name, branch_id), break_config:break_config_id(name, duration_minutes)')
            .eq('org_id', orgId)
            .eq('status', 'completed')
            .gt('overtime_seconds', 0)
            .gte('actual_completed_at', thirtyDaysAgoStr)
            .order('actual_completed_at', { ascending: false }),
        supabase
            .from('visits')
            .select('id, amount, payment_method, commission_amount, started_at, completed_at, service:services(name), client:clients(name), barber:staff(id, full_name)')
            .eq('org_id', orgId)
            .gte('completed_at', fromDate)
            .order('completed_at', { ascending: false })
            .limit(500),
    ])

    // Get user permissions
    let roleData = null
    if (currentStaff?.role_id) {
        const { data: role } = await supabase
            .from('roles')
            .select('permissions')
            .eq('id', currentStaff.role_id)
            .single()
        roleData = role
    }

    const { getEffectivePermissions } = await import('@/lib/permissions')
    const isOwnerOrAdmin = ['owner', 'admin'].includes(currentStaff?.role || '')
    const userPermissions = getEffectivePermissions(
        roleData?.permissions as Record<string, boolean> | undefined,
        isOwnerOrAdmin
    )

    return (
        <EquipoClient
            barbers={barbers ?? []}
            branches={branches ?? []}
            todayVisits={todayVisits ?? []}
            breakConfigs={breakConfigs ?? []}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            breakRequests={(breakRequests ?? []) as any}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            activeBreakEntries={(activeBreakEntries ?? []) as any}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            breakOvertimeHistory={(breakOvertimeHistory ?? []) as any}
            incentiveRules={incentiveRules ?? []}
            incentiveAchievements={incentiveAchievements ?? []}
            disciplinaryRules={disciplinaryRules ?? []}
            disciplinaryEvents={disciplinaryEvents ?? []}
            defaultPeriod={defaultPeriod}
            fromDate={fromDate}
            roles={(roles as Role[]) ?? []}
            isOwner={isOwner}
            permissions={userPermissions}
            serviceHistory={serviceHistory ?? []}
        />
    )
}
