import { redirect } from 'next/navigation'
import { isSuperAdmin, listTenants } from '@/lib/actions/super-admin'
import { AdminClient } from './admin-client'

export default async function SuperAdminPage() {
  const isAdmin = await isSuperAdmin()
  if (!isAdmin) redirect('/dashboard')

  const { data: tenants } = await listTenants()

  return <AdminClient tenants={tenants} />
}
