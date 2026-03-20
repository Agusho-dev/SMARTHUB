'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getLocalDateStr } from '@/lib/time-utils'
import { getServerOrgId } from '@/lib/actions/helpers'

export async function getExpenseTickets(branchId: string, startDate?: string, endDate?: string) {
    const supabase = await createClient()

    let query = supabase
        .from('expense_tickets')
        .select('*, created_by_staff:created_by(full_name), payment_account:payment_accounts(name, alias_or_cbu)')
        .eq('branch_id', branchId)
        .order('expense_date', { ascending: false })

    if (startDate) {
        query = query.gte('expense_date', startDate)
    }
    if (endDate) {
        query = query.lte('expense_date', endDate)
    }

    const { data, error } = await query
    if (error) {
      console.error('getExpenseTickets error:', error)
      return { error: 'Ocurrió un error. Intentá de nuevo.' }
    }
    return { expenses: data }
}

export async function createExpenseTicket(data: {
    branch_id: string
    amount: number
    category: string
    description?: string
    receipt_url?: string
    created_by?: string
    expense_date?: string
    payment_account_id?: string | null
}) {
    const supabase = await createClient()

    const orgId = await getServerOrgId()
    const { error } = await supabase.from('expense_tickets').insert([
        {
            branch_id: data.branch_id,
            amount: data.amount,
            category: data.category,
            description: data.description || null,
            receipt_url: data.receipt_url || null,
            created_by: data.created_by || null,
            expense_date: data.expense_date || getLocalDateStr(),
            payment_account_id: data.payment_account_id || null,
            org_id: orgId,
        },
    ])

    if (error) {
      console.error('createExpenseTicket error:', error)
      return { error: 'No se pudo crear el registro' }
    }

    revalidatePath('/dashboard/finanzas')
    return { success: true }
}

export async function deleteExpenseTicket(id: string) {
    const supabase = await createClient()

    const { error } = await supabase
        .from('expense_tickets')
        .delete()
        .eq('id', id)

    if (error) {
      console.error('deleteExpenseTicket error:', error)
      return { error: 'No se pudo eliminar el registro' }
    }

    revalidatePath('/dashboard/finanzas')
    return { success: true }
}
