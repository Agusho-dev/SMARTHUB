import { createClient } from '@/lib/supabase/server'
import { getOrgFromUser } from '@/lib/org-context'
import { redirect } from 'next/navigation'
import { ProductosClient } from './productos-client'
import { FeatureGate } from '@/components/dashboard/feature-gate'
import type { OrgPlan } from '@/lib/types/database'

export default async function ProductosPage() {
    const supabase = await createClient()
    const org = await getOrgFromUser()
    if (!org) redirect('/login')
    const orgId = org.orgId

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

    const [{ data: products }, { data: branches }, { data: sales }] =
        await Promise.all([
            supabase.from('products').select('*').eq('org_id', orgId).order('name'),
            supabase
                .from('branches')
                .select('*')
                .eq('org_id', orgId)
                .eq('is_active', true)
                .order('name'),
            supabase
                .from('product_sales')
                .select('*, product:product_id(name), barber:barber_id(full_name)')
                .eq('org_id', orgId)
                .gte('sold_at', startOfMonth)
                .order('sold_at', { ascending: false }),
        ])

    return (
        <FeatureGate feature="products" currentPlan={org.plan as OrgPlan}>
            <ProductosClient
                products={products ?? []}
                branches={branches ?? []}
                sales={sales ?? []}
            />
        </FeatureGate>
    )
}
