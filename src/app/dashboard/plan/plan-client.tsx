'use client'

import { Building2, Users, Sparkles, Check, Crown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { PlanUsage, PlanLimits } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'

function UsageBar({ current, limit, label }: { current: number; limit: number; label: string }) {
  const pct = limit === 999 ? 0 : Math.min(100, (current / limit) * 100)
  const isAtLimit = current >= limit && limit !== 999

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className={isAtLimit ? 'font-medium text-destructive' : 'font-medium'}>
          {current} / {limit === 999 ? 'ilimitado' : limit}
        </span>
      </div>
      {limit !== 999 && (
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isAtLimit ? 'bg-destructive' : pct > 80 ? 'bg-yellow-500' : 'bg-foreground'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  )
}

const FEATURE_LABELS: Record<string, string> = {
  queue_management: 'Gestión de cola',
  client_checkin: 'Check-in de clientes',
  basic_stats: 'Estadísticas básicas',
  staff_management: 'Gestión de equipo',
  advanced_stats: 'Estadísticas avanzadas',
  loyalty_program: 'Programa de fidelización',
  commissions: 'Comisiones por servicio',
  salary_management: 'Gestión de sueldos',
  products: 'Productos e inventario',
  facial_recognition: 'Reconocimiento facial',
  api_access: 'Acceso API',
  custom_branding: 'Marca personalizada',
  priority_support: 'Soporte prioritario',
}

interface PlanClientProps {
  usage: PlanUsage
  allPlans: {
    id: OrgPlan
    name: string
    limits: PlanLimits
    current: boolean
  }[]
}

export function PlanClient({ usage, allPlans }: PlanClientProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Plan y uso</h2>
        <p className="text-sm text-muted-foreground">
          Gestioná tu suscripción y controlá el uso de recursos
        </p>
      </div>

      {/* Current usage */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Plan actual</CardTitle>
              <CardDescription>Tu uso actual de recursos</CardDescription>
            </div>
            <Badge variant="outline" className="text-base px-3 py-1">
              <Crown className="size-4 mr-1.5" />
              {usage.planName}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <UsageBar
            current={usage.branches.current}
            limit={usage.branches.limit}
            label="Sucursales"
          />
          <UsageBar
            current={usage.services.current}
            limit={usage.services.limit}
            label="Servicios"
          />
          {usage.staffPerBranch.map((s) => (
            <UsageBar
              key={s.branchName}
              current={s.current}
              limit={s.limit}
              label={`Staff en ${s.branchName}`}
            />
          ))}
        </CardContent>
      </Card>

      {/* Plan comparison */}
      <div className="grid gap-6 md:grid-cols-3">
        {allPlans.map((plan) => (
          <Card
            key={plan.id}
            className={plan.current ? 'border-foreground' : ''}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{plan.name}</CardTitle>
                {plan.current && <Badge>Actual</Badge>}
              </div>
              <CardDescription className="space-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="size-3.5" />
                  {plan.limits.maxBranches === 999 ? 'Ilimitadas' : plan.limits.maxBranches} sucursal{plan.limits.maxBranches !== 1 ? 'es' : ''}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Users className="size-3.5" />
                  {plan.limits.maxStaffPerBranch === 999 ? 'Ilimitados' : plan.limits.maxStaffPerBranch} staff por sucursal
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Sparkles className="size-3.5" />
                  {plan.limits.maxServices === 999 ? 'Ilimitados' : plan.limits.maxServices} servicios
                </div>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {plan.limits.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="size-3.5 text-green-500 shrink-0" />
                    {FEATURE_LABELS[f] || f}
                  </li>
                ))}
              </ul>
              {!plan.current && (
                <Button className="w-full mt-4" variant={plan.id === 'pro' ? 'default' : 'outline'}>
                  {plan.id === 'enterprise' ? 'Contactar ventas' : 'Actualizar plan'}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
