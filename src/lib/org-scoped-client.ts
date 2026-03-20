/**
 * OrgScoped: provides org_id context for multi-tenant queries.
 * Returns the raw Supabase client + org_id for full type inference.
 *
 * Usage:
 *   const { db, orgId } = await createOrgScopedAdmin()
 *
 *   // Reads: chain .eq('org_id', orgId)
 *   const { data } = await db.from('branches').select('*').eq('org_id', orgId)
 *
 *   // Inserts: include org_id in payload
 *   await db.from('visits').insert({ branch_id, client_id, org_id: orgId })
 *
 *   // Auth/storage: use db directly (no org_id needed)
 *   db.auth.admin.createUser(...)
 */
export interface OrgScoped {
  db: ReturnType<typeof import('@/lib/supabase/server').createAdminClient>
  orgId: string
}
