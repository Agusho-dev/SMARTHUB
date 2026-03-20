'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { updateAppSettings, updateRewardsConfig } from '@/lib/actions/settings'
import { updateWhiteLabelConfig } from '@/lib/actions/white-label'
import {
  upsertCustomFieldDefinition,
  deleteCustomFieldDefinition,
} from '@/lib/actions/custom-fields'
import type { AppSettings, RewardsConfig, WhiteLabelConfig, CustomFieldDefinition, CustomFieldEntityType, CustomFieldType } from '@/lib/types/database'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Clock, UserX, Gift, Save, Timer, AlertTriangle, Palette, Lock, Plus, Pencil, Trash2, ListFilter } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const DAY_OPTIONS = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
]

interface Props {
  appSettings: AppSettings | null
  rewardsConfig: RewardsConfig[]
  whiteLabelConfig?: WhiteLabelConfig | null
  orgPlan?: string
  customFields?: CustomFieldDefinition[]
}

export function ConfiguracionClient({ appSettings, rewardsConfig, whiteLabelConfig, orgPlan = 'basic', customFields = [] }: Props) {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Configuración</h2>

      <div className="grid gap-6 lg:grid-cols-2">
        <BusinessHoursCard settings={appSettings} />
        <ThresholdsCard settings={appSettings} />
        <ShiftEndMarginCard settings={appSettings} />
        <NextClientAlertCard settings={appSettings} />
      </div>

      <BrandingSection config={whiteLabelConfig} orgPlan={orgPlan} />

      <RewardsSection configs={rewardsConfig} />

      <CustomFieldsSection fields={customFields} orgPlan={orgPlan} />
    </div>
  )
}

/* ─── Business Hours ─── */

function BusinessHoursCard({ settings }: { settings: AppSettings | null }) {
  const [open, setOpen] = useState(settings?.business_hours_open ?? '09:00')
  const [close, setClose] = useState(settings?.business_hours_close ?? '21:00')
  const [days, setDays] = useState<number[]>(
    settings?.business_days ?? [1, 2, 3, 4, 5, 6]
  )
  const [isPending, startTransition] = useTransition()

  const toggleDay = (day: number) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    )
  }

  const handleSave = () => {
    const fd = new FormData()
    fd.set('business_hours_open', open)
    fd.set('business_hours_close', close)
    fd.set('business_days', days.join(','))
    fd.set('lost_client_days', String(settings?.lost_client_days ?? 40))
    fd.set('at_risk_client_days', String(settings?.at_risk_client_days ?? 25))

    startTransition(async () => {
      const result = await updateAppSettings(fd)
      if (result.error) toast.error(result.error)
      else toast.success('Horarios actualizados')
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Clock className="size-5 text-muted-foreground" />
          <CardTitle>Horarios de atención</CardTitle>
        </div>
        <CardDescription>Aplica a todas las sucursales</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="hours-open">Apertura</Label>
            <Input
              id="hours-open"
              type="time"
              value={open}
              onChange={(e) => setOpen(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hours-close">Cierre</Label>
            <Input
              id="hours-close"
              type="time"
              value={close}
              onChange={(e) => setClose(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Días de atención</Label>
          <div className="flex flex-wrap gap-2">
            {DAY_OPTIONS.map((d) => (
              <Button
                key={d.value}
                type="button"
                size="sm"
                variant={days.includes(d.value) ? 'default' : 'outline'}
                onClick={() => toggleDay(d.value)}
              >
                {d.label}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={isPending}>
          <Save className="mr-2 size-4" />
          {isPending ? 'Guardando...' : 'Guardar horarios'}
        </Button>
      </CardFooter>
    </Card>
  )
}

/* ─── Thresholds ─── */

function ThresholdsCard({ settings }: { settings: AppSettings | null }) {
  const [lostDays, setLostDays] = useState(settings?.lost_client_days ?? 40)
  const [riskDays, setRiskDays] = useState(settings?.at_risk_client_days ?? 25)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    const fd = new FormData()
    fd.set('lost_client_days', String(lostDays))
    fd.set('at_risk_client_days', String(riskDays))
    fd.set('business_hours_open', settings?.business_hours_open ?? '09:00')
    fd.set('business_hours_close', settings?.business_hours_close ?? '21:00')
    fd.set(
      'business_days',
      (settings?.business_days ?? [1, 2, 3, 4, 5, 6]).join(',')
    )

    startTransition(async () => {
      const result = await updateAppSettings(fd)
      if (result.error) toast.error(result.error)
      else toast.success('Umbrales actualizados')
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <UserX className="size-5 text-muted-foreground" />
          <CardTitle>Umbrales de cliente</CardTitle>
        </div>
        <CardDescription>
          Define cuándo un cliente está en riesgo o se considera perdido
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="risk-days">Días para "en riesgo"</Label>
          <div className="flex items-center gap-3">
            <Input
              id="risk-days"
              type="number"
              min={1}
              value={riskDays}
              onChange={(e) => setRiskDays(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">
              días sin visita
            </span>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="lost-days">Días para "perdido"</Label>
          <div className="flex items-center gap-3">
            <Input
              id="lost-days"
              type="number"
              min={1}
              value={lostDays}
              onChange={(e) => setLostDays(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">
              días sin visita
            </span>
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">
            <strong>En riesgo:</strong> {riskDays}–{lostDays - 1} días sin
            visitar &middot; <strong>Perdido:</strong> {lostDays}+ días sin
            visitar
          </p>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={isPending}>
          <Save className="mr-2 size-4" />
          {isPending ? 'Guardando...' : 'Guardar umbrales'}
        </Button>
      </CardFooter>
    </Card>
  )
}

/* ─── Shift End Margin ─── */

function ShiftEndMarginCard({ settings }: { settings: AppSettings | null }) {
  const [margin, setMargin] = useState(settings?.shift_end_margin_minutes ?? 35)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    const fd = new FormData()
    fd.set('shift_end_margin_minutes', String(margin))
    fd.set('lost_client_days', String(settings?.lost_client_days ?? 40))
    fd.set('at_risk_client_days', String(settings?.at_risk_client_days ?? 25))
    fd.set('business_hours_open', settings?.business_hours_open ?? '09:00')
    fd.set('business_hours_close', settings?.business_hours_close ?? '21:00')
    fd.set(
      'business_days',
      (settings?.business_days ?? [1, 2, 3, 4, 5, 6]).join(',')
    )

    startTransition(async () => {
      const result = await updateAppSettings(fd)
      if (result.error) toast.error(result.error)
      else toast.success('Margen de cierre actualizado')
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Timer className="size-5 text-muted-foreground" />
          <CardTitle>Margen de cierre de turno</CardTitle>
        </div>
        <CardDescription>
          Minutos antes del fin de turno en que el barbero deja de recibir nuevos clientes en la tablet
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="margin-minutes">Margen (minutos)</Label>
          <div className="flex items-center gap-3">
            <Input
              id="margin-minutes"
              type="number"
              min={0}
              max={120}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">
              minutos antes de que termine el turno
            </span>
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">
            Si un barbero termina a las 21:00 y el margen es {margin} min, no recibirá
            clientes nuevos a partir de las{' '}
            {(() => {
              const d = new Date()
              d.setHours(21, 0, 0, 0)
              d.setMinutes(d.getMinutes() - margin)
              return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
            })()}
          </p>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={isPending}>
          <Save className="mr-2 size-4" />
          {isPending ? 'Guardando...' : 'Guardar margen'}
        </Button>
      </CardFooter>
    </Card>
  )
}

/* ─── Next Client Alert ─── */

function NextClientAlertCard({ settings }: { settings: AppSettings | null }) {
  const [minutes, setMinutes] = useState(settings?.next_client_alert_minutes ?? 5)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    const fd = new FormData()
    fd.set('next_client_alert_minutes', String(minutes))
    fd.set('lost_client_days', String(settings?.lost_client_days ?? 40))
    fd.set('at_risk_client_days', String(settings?.at_risk_client_days ?? 25))
    fd.set('business_hours_open', settings?.business_hours_open ?? '09:00')
    fd.set('business_hours_close', settings?.business_hours_close ?? '21:00')
    fd.set(
      'business_days',
      (settings?.business_days ?? [1, 2, 3, 4, 5, 6]).join(',')
    )

    startTransition(async () => {
      const result = await updateAppSettings(fd)
      if (result.error) toast.error(result.error)
      else toast.success('Alerta entre clientes actualizada')
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <CardTitle>Alerta entre clientes</CardTitle>
        </div>
        <CardDescription>
          Tiempo máximo que un barbero puede estar sin atender al siguiente cliente antes de recibir una alerta
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="alert-minutes">Tiempo de gracia (minutos)</Label>
          <div className="flex items-center gap-3">
            <Input
              id="alert-minutes"
              type="number"
              min={1}
              max={30}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">
              minutos antes de la alerta
            </span>
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">
            Si el barbero termina un corte y tiene clientes esperando, se le dará{' '}
            <strong>{minutes} minuto{minutes !== 1 ? 's' : ''}</strong> antes de mostrar
            una alerta con sonido y vibración para que comience a atender.
          </p>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} disabled={isPending}>
          <Save className="mr-2 size-4" />
          {isPending ? 'Guardando...' : 'Guardar alerta'}
        </Button>
      </CardFooter>
    </Card>
  )
}

/* ─── Branding / White-label ─── */

function BrandingSection({ config, orgPlan }: { config?: WhiteLabelConfig | null; orgPlan: string }) {
  const isEnterprise = orgPlan === 'enterprise'
  const [appName, setAppName] = useState(config?.app_name ?? '')
  const [logoUrl, setLogoUrl] = useState(config?.logo_url ?? '')
  const [faviconUrl, setFaviconUrl] = useState(config?.favicon_url ?? '')
  const [primaryColor, setPrimaryColor] = useState(config?.primary_color ?? '#000000')
  const [secondaryColor, setSecondaryColor] = useState(config?.secondary_color ?? '#ffffff')
  const [accentColor, setAccentColor] = useState(config?.accent_color ?? '#3b82f6')
  const [sidebarColor, setSidebarColor] = useState(config?.sidebar_color ?? '')
  const [customDomain, setCustomDomain] = useState(config?.custom_domain ?? '')
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    startTransition(async () => {
      const result = await updateWhiteLabelConfig({
        app_name: appName || null,
        logo_url: logoUrl || null,
        favicon_url: faviconUrl || null,
        primary_color: primaryColor,
        secondary_color: secondaryColor,
        accent_color: accentColor,
        sidebar_color: sidebarColor || null,
        custom_domain: customDomain || null,
      })
      if (result.error) toast.error(result.error)
      else toast.success('Branding actualizado. Recargá la página para ver los cambios.')
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Palette className="size-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Marca y apariencia</h3>
        {!isEnterprise && (
          <Badge variant="secondary" className="ml-2 gap-1">
            <Lock className="size-3" />
            Enterprise
          </Badge>
        )}
      </div>

      {!isEnterprise && (
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            La personalización de marca está disponible en el plan Enterprise.
            Actualizá tu plan para acceder a colores, logos y dominio personalizado.
          </CardContent>
        </Card>
      )}

      {isEnterprise && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Identidad</CardTitle>
              <CardDescription>Nombre, logo y favicon de tu organización</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="app-name">Nombre de la app</Label>
                <Input
                  id="app-name"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="SmartHub"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="logo-url">URL del logo</Label>
                <Input
                  id="logo-url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="favicon-url">URL del favicon</Label>
                <Input
                  id="favicon-url"
                  value={faviconUrl}
                  onChange={(e) => setFaviconUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              {(logoUrl || faviconUrl) && (
                <div className="flex items-center gap-4 rounded-lg bg-muted/50 p-3">
                  {logoUrl && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Logo</p>
                      <img src={logoUrl} alt="Logo preview" className="h-8 w-auto rounded object-contain" />
                    </div>
                  )}
                  {faviconUrl && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Favicon</p>
                      <img src={faviconUrl} alt="Favicon preview" className="size-6 rounded object-contain" />
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Colores</CardTitle>
              <CardDescription>Personalizá los colores del tema</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primary-color">Primario</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      id="primary-color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-input bg-transparent"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="flex-1 font-mono text-xs"
                      maxLength={7}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondary-color">Secundario</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      id="secondary-color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-input bg-transparent"
                    />
                    <Input
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="flex-1 font-mono text-xs"
                      maxLength={7}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="accent-color">Acento</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      id="accent-color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-input bg-transparent"
                    />
                    <Input
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="flex-1 font-mono text-xs"
                      maxLength={7}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sidebar-color">Sidebar</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      id="sidebar-color"
                      value={sidebarColor || '#000000'}
                      onChange={(e) => setSidebarColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded border border-input bg-transparent"
                    />
                    <Input
                      value={sidebarColor}
                      onChange={(e) => setSidebarColor(e.target.value)}
                      className="flex-1 font-mono text-xs"
                      placeholder="Por defecto"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 rounded-lg bg-muted/50 p-3">
                <div className="size-8 rounded" style={{ backgroundColor: primaryColor }} title="Primario" />
                <div className="size-8 rounded border" style={{ backgroundColor: secondaryColor }} title="Secundario" />
                <div className="size-8 rounded" style={{ backgroundColor: accentColor }} title="Acento" />
                {sidebarColor && <div className="size-8 rounded" style={{ backgroundColor: sidebarColor }} title="Sidebar" />}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Dominio personalizado</CardTitle>
              <CardDescription>Usá tu propio dominio para acceder a la plataforma</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="custom-domain">Dominio</Label>
                <Input
                  id="custom-domain"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="app.tuempresa.com"
                />
              </div>
              {customDomain && (
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">
                    Para activar tu dominio personalizado, agregá un registro CNAME apuntando{' '}
                    <code className="rounded bg-muted px-1">{customDomain}</code> a{' '}
                    <code className="rounded bg-muted px-1">cname.vercel-dns.com</code>
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button onClick={handleSave} disabled={isPending}>
                <Save className="mr-2 size-4" />
                {isPending ? 'Guardando...' : 'Guardar branding'}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  )
}

/* ─── Rewards ─── */

function RewardsSection({ configs }: { configs: RewardsConfig[] }) {
  const [editing, setEditing] = useState<RewardsConfig | null>(null)
  const [isNew, setIsNew] = useState(false)

  const startNew = () => {
    setEditing({
      id: '',
      org_id: '',
      branch_id: null,
      points_per_visit: 10,
      redemption_threshold: 100,
      reward_description: '',
      is_active: true,
      created_at: '',
      updated_at: '',
    })
    setIsNew(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gift className="size-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Recompensas</h3>
        </div>
        <Button size="sm" onClick={startNew}>
          Agregar configuración
        </Button>
      </div>

      {editing && (
        <RewardForm
          config={editing}
          isNew={isNew}
          onClose={() => {
            setEditing(null)
            setIsNew(false)
          }}
        />
      )}

      {configs.length === 0 && !editing && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No hay configuraciones de recompensas
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {configs.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  {c.reward_description || 'Sin descripción'}
                </CardTitle>
                <Badge variant={c.is_active ? 'default' : 'secondary'}>
                  {c.is_active ? 'Activo' : 'Inactivo'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Puntos por visita:</span>{' '}
                {c.points_per_visit}
              </p>
              <p>
                <span className="text-muted-foreground">Umbral de canje:</span>{' '}
                {c.redemption_threshold} puntos
              </p>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditing(c)
                  setIsNew(false)
                }}
              >
                Editar
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}

function RewardForm({
  config,
  isNew,
  onClose,
}: {
  config: RewardsConfig
  isNew: boolean
  onClose: () => void
}) {
  const [ppv, setPpv] = useState(config.points_per_visit)
  const [threshold, setThreshold] = useState(config.redemption_threshold)
  const [desc, setDesc] = useState(config.reward_description)
  const [active, setActive] = useState(config.is_active)
  const [isPending, startTransition] = useTransition()

  const handleSave = () => {
    const fd = new FormData()
    if (!isNew) fd.set('id', config.id)
    fd.set('points_per_visit', String(ppv))
    fd.set('redemption_threshold', String(threshold))
    fd.set('reward_description', desc)
    fd.set('is_active', String(active))

    startTransition(async () => {
      const result = await updateRewardsConfig(fd)
      if (result.error) toast.error(result.error)
      else {
        toast.success(isNew ? 'Recompensa creada' : 'Recompensa actualizada')
        onClose()
      }
    })
  }

  return (
    <Card className="border-primary/30">
      <CardHeader>
        <CardTitle className="text-base">
          {isNew ? 'Nueva recompensa' : 'Editar recompensa'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Descripción</Label>
          <Input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Ej: Corte gratis al acumular puntos"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Puntos por visita</Label>
            <Input
              type="number"
              min={1}
              value={ppv}
              onChange={(e) => setPpv(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label>Umbral de canje</Label>
            <Input
              type="number"
              min={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={active ? 'default' : 'outline'}
            onClick={() => setActive(!active)}
          >
            {active ? 'Activo' : 'Inactivo'}
          </Button>
        </div>
      </CardContent>
      <CardFooter className="gap-2">
        <Button onClick={handleSave} disabled={isPending}>
          <Save className="mr-2 size-4" />
          {isPending ? 'Guardando...' : 'Guardar'}
        </Button>
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
      </CardFooter>
    </Card>
  )
}

/* ─── Custom Fields Section ─── */

const ENTITY_TABS: { value: CustomFieldEntityType; label: string }[] = [
  { value: 'client', label: 'Clientes' },
  { value: 'staff', label: 'Staff' },
  { value: 'service', label: 'Servicios' },
  { value: 'visit', label: 'Visitas' },
]

const FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  text: 'Texto',
  number: 'Número',
  boolean: 'Sí/No',
  select: 'Selección',
  date: 'Fecha',
}

const emptyFieldForm = {
  id: '',
  entity_type: 'client' as CustomFieldEntityType,
  field_label: '',
  field_type: 'text' as CustomFieldType,
  options: '',
  is_required: false,
  sort_order: '0',
}

function CustomFieldsSection({ fields, orgPlan }: { fields: CustomFieldDefinition[]; orgPlan: string }) {
  const [isPending, startTransition] = useTransition()
  const [localFields, setLocalFields] = useState(fields)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyFieldForm)
  const [activeTab, setActiveTab] = useState<CustomFieldEntityType>('client')

  const isEnterprise = orgPlan === 'enterprise'
  const filteredFields = localFields.filter(f => f.entity_type === activeTab)

  function openCreate() {
    setForm({ ...emptyFieldForm, entity_type: activeTab })
    setDialogOpen(true)
  }

  function openEdit(field: CustomFieldDefinition) {
    setForm({
      id: field.id,
      entity_type: field.entity_type,
      field_label: field.field_label,
      field_type: field.field_type,
      options: Array.isArray(field.options) ? field.options.join(', ') : '',
      is_required: field.is_required,
      sort_order: String(field.sort_order),
    })
    setDialogOpen(true)
  }

  function handleSubmit() {
    const fd = new FormData()
    if (form.id) fd.set('id', form.id)
    fd.set('entity_type', form.entity_type)
    fd.set('field_label', form.field_label)
    fd.set('field_type', form.field_type)
    fd.set('options', form.options)
    fd.set('is_required', String(form.is_required))
    fd.set('sort_order', form.sort_order)

    startTransition(async () => {
      const res = await upsertCustomFieldDefinition(fd)
      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success(form.id ? 'Campo actualizado' : 'Campo creado')
        setDialogOpen(false)
        // Optimistic update for edits
        if (form.id) {
          setLocalFields(prev => prev.map(f => f.id === form.id ? {
            ...f,
            field_label: form.field_label,
            field_type: form.field_type,
            options: form.field_type === 'select' ? form.options.split(',').map(o => o.trim()).filter(Boolean) : null,
            is_required: form.is_required,
            sort_order: parseInt(form.sort_order) || 0,
          } : f))
        }
      }
    })
  }

  function handleDelete() {
    if (!deleteId) return
    startTransition(async () => {
      const res = await deleteCustomFieldDefinition(deleteId)
      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success('Campo eliminado')
        setLocalFields(prev => prev.filter(f => f.id !== deleteId))
        setDeleteId(null)
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ListFilter className="size-5" />
              Campos Personalizados
            </CardTitle>
            <CardDescription>
              Definí campos adicionales para tus entidades.
              {!isEnterprise && (
                <Badge variant="outline" className="ml-2">Enterprise</Badge>
              )}
            </CardDescription>
          </div>
          {isEnterprise && (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              Nuevo campo
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!isEnterprise ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
            <Lock className="size-8" />
            <p>Los campos personalizados están disponibles en el plan Enterprise.</p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={v => setActiveTab(v as CustomFieldEntityType)}>
            <TabsList>
              {ENTITY_TABS.map(tab => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                  {localFields.filter(f => f.entity_type === tab.value).length > 0 && (
                    <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">
                      {localFields.filter(f => f.entity_type === tab.value).length}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
            {ENTITY_TABS.map(tab => (
              <TabsContent key={tab.value} value={tab.value}>
                <div className={isPending ? 'pointer-events-none opacity-50' : ''}>
                  {filteredFields.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      Sin campos personalizados para {tab.label.toLowerCase()}.
                    </p>
                  ) : (
                    <div className="divide-y rounded-lg border">
                      {filteredFields.map(field => (
                        <div key={field.id} className="flex items-center justify-between px-4 py-3">
                          <div>
                            <p className="font-medium">{field.field_label}</p>
                            <p className="text-sm text-muted-foreground">
                              {FIELD_TYPE_LABELS[field.field_type]}
                              {field.is_required && <Badge variant="destructive" className="ml-2 text-[10px]">Requerido</Badge>}
                              {field.field_type === 'select' && Array.isArray(field.options) && (
                                <span className="ml-2">({field.options.join(', ')})</span>
                              )}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(field)}>
                              <Pencil className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => setDeleteId(field.id)}>
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form.id ? 'Editar campo' : 'Nuevo campo personalizado'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Nombre del campo</Label>
              <Input
                value={form.field_label}
                onChange={e => setForm(f => ({ ...f, field_label: e.target.value }))}
                placeholder="Ej: Fecha de cumpleaños"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={form.field_type} onValueChange={v => setForm(f => ({ ...f, field_type: v as CustomFieldType }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(FIELD_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Orden</Label>
                <Input
                  type="number"
                  value={form.sort_order}
                  onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))}
                  min={0}
                />
              </div>
            </div>

            {form.field_type === 'select' && (
              <div className="space-y-2">
                <Label>Opciones (separadas por coma)</Label>
                <Input
                  value={form.options}
                  onChange={e => setForm(f => ({ ...f, options: e.target.value }))}
                  placeholder="Opción 1, Opción 2, Opción 3"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <Switch
                checked={form.is_required}
                onCheckedChange={v => setForm(f => ({ ...f, is_required: v }))}
              />
              <Label>Campo requerido</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={isPending || !form.field_label}>
              {isPending ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Crear campo'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar campo?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará el campo y todos sus valores asociados permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isPending}>
              {isPending ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
