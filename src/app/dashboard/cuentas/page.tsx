import { createClient } from '@/lib/supabase/server'
import { getOrgIdFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { CuentasClient } from './cuentas-client'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Cuentas de cobro',
}

export default async function CuentasPage() {
  const supabase = await createClient()
  const orgId = await getOrgIdFromUser()
  if (!orgId) redirect('/login')

  const [{ data: accounts }, { data: branches }] = await Promise.all([
    supabase.from('payment_accounts').select('*, branch:branches(name)').eq('org_id', orgId).order('name'),
    supabase.from('branches').select('*').eq('org_id', orgId).eq('is_active', true).order('name'),
  ])
  return <CuentasClient accounts={accounts ?? []} branches={branches ?? []} />
}
