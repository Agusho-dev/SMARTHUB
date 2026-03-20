'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { updateTenantPlan, updateTenantStatus } from '@/lib/actions/super-admin'
import type { OrgPlan, OrgStatus } from '@/lib/types/database'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Shield, Building2, Users, GitBranch } from 'lucide-react'

interface TenantSummary {
  id: string
  name: string
  slug: string
  vertical: string
  plan: OrgPlan
  status: OrgStatus
  created_at: string
  trial_ends_at: string | null
  branch_count: number
  staff_count: number
}

const STATUS_COLORS: Record<OrgStatus, string> = {
  trial: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  active: 'bg-green-500/15 text-green-700 dark:text-green-400',
  suspended: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400',
  churned: 'bg-red-500/15 text-red-700 dark:text-red-400',
}

const STATUS_LABELS: Record<OrgStatus, string> = {
  trial: 'Prueba',
  active: 'Activa',
  suspended: 'Suspendida',
  churned: 'Cancelada',
}

const PLAN_LABELS: Record<OrgPlan, string> = {
  basic: 'Básico',
  pro: 'Pro',
  enterprise: 'Enterprise',
}

interface Props {
  tenants: TenantSummary[]
}

export function AdminClient({ tenants: initialTenants }: Props) {
  const [tenants, setTenants] = useState(initialTenants)

  const totalOrgs = tenants.length
  const activeOrgs = tenants.filter((t) => t.status === 'active' || t.status === 'trial').length
  const totalStaff = tenants.reduce((sum, t) => sum + t.staff_count, 0)
  const totalBranches = tenants.reduce((sum, t) => sum + t.branch_count, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="size-6" />
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Super Admin</h2>
          <p className="text-sm text-muted-foreground">Gestión de todos los tenants de la plataforma</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Building2} label="Organizaciones" value={totalOrgs} />
        <MetricCard icon={Building2} label="Activas" value={activeOrgs} />
        <MetricCard icon={GitBranch} label="Sucursales" value={totalBranches} />
        <MetricCard icon={Users} label="Staff total" value={totalStaff} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tenants</CardTitle>
          <CardDescription>{totalOrgs} organizaciones registradas</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organización</TableHead>
                <TableHead>Vertical</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-center">Sucursales</TableHead>
                <TableHead className="text-center">Staff</TableHead>
                <TableHead>Creada</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.map((tenant) => (
                <TenantRow
                  key={tenant.id}
                  tenant={tenant}
                  onUpdate={(updated) => {
                    setTenants((prev) =>
                      prev.map((t) => (t.id === updated.id ? updated : t))
                    )
                  }}
                />
              ))}
              {tenants.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No hay organizaciones registradas
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function MetricCard({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: number }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 pt-6">
        <div className="rounded-lg bg-muted p-2">
          <Icon className="size-5 text-muted-foreground" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function TenantRow({
  tenant,
  onUpdate,
}: {
  tenant: TenantSummary
  onUpdate: (t: TenantSummary) => void
}) {
  const [isPending, startTransition] = useTransition()

  const handlePlanChange = (plan: string) => {
    startTransition(async () => {
      const result = await updateTenantPlan(tenant.id, plan as OrgPlan)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success(`Plan actualizado a ${PLAN_LABELS[plan as OrgPlan]}`)
        onUpdate({ ...tenant, plan: plan as OrgPlan })
      }
    })
  }

  const handleStatusChange = (status: string) => {
    startTransition(async () => {
      const result = await updateTenantStatus(tenant.id, status as OrgStatus)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success(`Estado actualizado a ${STATUS_LABELS[status as OrgStatus]}`)
        onUpdate({ ...tenant, status: status as OrgStatus })
      }
    })
  }

  return (
    <TableRow className={isPending ? 'opacity-50' : ''}>
      <TableCell>
        <div>
          <p className="font-medium">{tenant.name}</p>
          <p className="text-xs text-muted-foreground">{tenant.slug}</p>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="capitalize">
          {tenant.vertical}
        </Badge>
      </TableCell>
      <TableCell>
        <Select value={tenant.plan} onValueChange={handlePlanChange} disabled={isPending}>
          <SelectTrigger className="h-8 w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="basic">Básico</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <Select value={tenant.status} onValueChange={handleStatusChange} disabled={isPending}>
          <SelectTrigger className="h-8 w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="trial">Prueba</SelectItem>
            <SelectItem value="active">Activa</SelectItem>
            <SelectItem value="suspended">Suspendida</SelectItem>
            <SelectItem value="churned">Cancelada</SelectItem>
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="text-center">{tenant.branch_count}</TableCell>
      <TableCell className="text-center">{tenant.staff_count}</TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {new Date(tenant.created_at).toLocaleDateString('es-AR')}
      </TableCell>
      <TableCell>
        <Button variant="ghost" size="sm" disabled>
          Ver detalle
        </Button>
      </TableCell>
    </TableRow>
  )
}
