import Link from 'next/link'
import { Lock } from 'lucide-react'
import { canUseFeature, getMinPlanForFeature } from '@/lib/billing'
import type { OrgPlan } from '@/lib/types/database'
import { Button } from '@/components/ui/button'

const FEATURE_LABELS: Record<string, string> = {
  advanced_stats: 'Estadísticas Avanzadas',
  loyalty_program: 'Programa de Fidelización',
  commissions: 'Reglas de Comisiones',
  salary_management: 'Gestión de Sueldos',
  products: 'Productos',
  discipline_system: 'Sistema Disciplinario',
  custom_fields: 'Campos Personalizados',
}

interface FeatureGateProps {
  feature: string
  currentPlan: OrgPlan
  children: React.ReactNode
}

export function FeatureGate({ feature, currentPlan, children }: FeatureGateProps) {
  if (canUseFeature(currentPlan, feature)) {
    return <>{children}</>
  }

  const minPlan = getMinPlanForFeature(feature)
  const label = FEATURE_LABELS[feature] ?? feature

  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-muted">
          <Lock className="size-8 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold">{label}</h2>
        <p className="text-muted-foreground">
          Esta funcionalidad está disponible a partir del plan{' '}
          <span className="font-semibold text-foreground">{minPlan}</span>.
          Actualizá tu plan para desbloquearla.
        </p>
        <Button asChild>
          <Link href="/dashboard/plan">Ver planes</Link>
        </Button>
      </div>
    </div>
  )
}
