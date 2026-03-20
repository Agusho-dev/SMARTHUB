'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Building2,
  Scissors,
  Sparkles,
  Users,
  BarChart3,
  DollarSign,
  Settings,
  Menu,
  LogOut,
  ListOrdered,
  Gift,
  Coffee,
  Wallet,
  CalendarDays,
  Banknote,
  Trophy,
  AlertTriangle,
  Package,
  Shield,
  Percent,
} from 'lucide-react'
import { logout } from '@/lib/actions/auth'
import { switchOrg } from '@/lib/actions/org-switcher'
import { useBranchStore } from '@/stores/branch-store'
import type { Branch, WhiteLabelConfig, OrgPlan } from '@/lib/types/database'
import { ROUTE_FEATURE_GATES, canUseFeature, getMinPlanForFeature } from '@/lib/billing'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const navItems = [
  { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard, requiredPermissions: ['dashboard.home'] },
  { href: '/dashboard/cola', label: 'Cola', icon: ListOrdered, requiredPermissions: ['queue.view'] },
  { href: '/dashboard/sucursales', label: 'Sucursales', icon: Building2, requiredPermissions: ['branches.view'] },
  { href: '/dashboard/equipo', label: 'Equipo', icon: Scissors, requiredPermissions: ['staff.view', 'roles.manage', 'breaks.view', 'incentives.view', 'discipline.view'] },
  { href: '/dashboard/servicios', label: 'Servicios', icon: Sparkles, requiredPermissions: ['services.view'] },
  { href: '/dashboard/productos', label: 'Productos', icon: Package, requiredPermissions: ['services.view'] },
  { href: '/dashboard/clientes', label: 'Clientes', icon: Users, requiredPermissions: ['clients.view'] },
  { href: '/dashboard/fidelizacion', label: 'Fidelización', icon: Gift, requiredPermissions: ['rewards.view'] },
  { href: '/dashboard/estadisticas', label: 'Estadísticas', icon: BarChart3, requiredPermissions: ['stats.view'] },
  { href: '/dashboard/comisiones', label: 'Comisiones', icon: Percent, requiredPermissions: ['finances.view'] },
  { href: '/dashboard/finanzas', label: 'Finanzas', icon: DollarSign, requiredPermissions: ['finances.view', 'salary.view'] },
  { href: '/dashboard/calendario', label: 'Calendario', icon: CalendarDays, requiredPermissions: ['calendar.view'] },
  { href: '/dashboard/configuracion', label: 'Configuración', icon: Settings, requiredPermissions: ['settings.view'] },
  { href: '/dashboard/plan', label: 'Plan', icon: Wallet, requiredPermissions: ['settings.view'] },
]


interface OrgInfo {
  id: string
  name: string
  slug: string
}

interface DashboardShellProps {
  user: { full_name: string; email: string | null; role: string }
  branches: Branch[]
  permissions: Record<string, boolean>
  orgs?: OrgInfo[]
  currentOrgId?: string
  trialDaysRemaining?: number | null
  whiteLabelConfig?: WhiteLabelConfig | null
  orgPlan?: OrgPlan
  isSuperAdmin?: boolean
  children: React.ReactNode
}

export function DashboardShell({ user, branches, permissions, orgs = [], currentOrgId, trialDaysRemaining, whiteLabelConfig, orgPlan = 'basic', isSuperAdmin = false, children }: DashboardShellProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { selectedBranchId, setSelectedBranchId } = useBranchStore()
  const [, startTransition] = useTransition()

  const handleLogout = () => startTransition(() => logout())
  const currentOrg = orgs.find((o) => o.id === currentOrgId) ?? orgs[0]
  const showOrgSwitcher = orgs.length > 1
  const displayName = whiteLabelConfig?.app_name || currentOrg?.name || 'SmartHub'
  const logoUrl = whiteLabelConfig?.logo_url

  const handleSwitchOrg = (orgId: string) => {
    startTransition(async () => {
      await switchOrg(orgId)
      window.location.reload()
    })
  }

  const initials = user.full_name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  function NavLinks() {
    return (
      <nav className="flex flex-col gap-1 px-3">
        {navItems
          .filter(item => item.requiredPermissions.some(pred => permissions[pred]))
          .map((item) => {
            const isActive =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href)
            const gatedFeature = ROUTE_FEATURE_GATES[item.href]
            const isLocked = gatedFeature ? !canUseFeature(orgPlan, gatedFeature) : false
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground',
                  isLocked && 'opacity-50'
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {item.label}
                {isLocked && (
                  <span className="ml-auto rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    {getMinPlanForFeature(gatedFeature)}
                  </span>
                )}
              </Link>
            )
          })}
        {isSuperAdmin && (
          <Link
            href="/dashboard/admin"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors mt-2 border-t border-sidebar-border pt-3',
              pathname.startsWith('/dashboard/admin')
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
            )}
          >
            <Shield className="size-4 shrink-0" />
            Super Admin
          </Link>
        )}
      </nav>
    )
  }

  function SidebarContent() {
    return (
      <div className="flex h-full flex-col">
        <div className="flex h-14 items-center gap-2 px-4">
          {showOrgSwitcher ? (
            <Select value={currentOrgId ?? ''} onValueChange={handleSwitchOrg}>
              <SelectTrigger className="h-9 w-full border-sidebar-border bg-sidebar text-sidebar-foreground">
                <div className="flex items-center gap-2 truncate">
                  <Building2 className="size-4 shrink-0" />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent>
                {orgs.map((org) => (
                  <SelectItem key={org.id} value={org.id}>
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="flex items-center gap-2 px-2">
              {logoUrl ? (
                <Image src={logoUrl} alt={displayName} width={24} height={24} className="size-6 shrink-0 rounded object-contain" />
              ) : (
                <Building2 className="size-5 shrink-0" />
              )}
              <span className="text-lg font-bold tracking-tight truncate">
                {displayName}
              </span>
            </div>
          )}
        </div>
        <Separator className="bg-sidebar-border" />
        <ScrollArea className="flex-1 py-4">
          <NavLinks />
        </ScrollArea>
        <Separator className="bg-sidebar-border" />
        <div className="p-4">
          <p className="text-xs text-sidebar-foreground/50">
            {user.role === 'owner' ? 'Propietario' : 'Administrador'}
          </p>
          <p className="truncate text-sm font-medium">{user.full_name}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <SidebarContent />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-64 p-0 bg-sidebar text-sidebar-foreground"
          showCloseButton={false}
        >
          <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
          <SidebarContent />
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-4 border-b px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>

          <div className="flex items-center gap-2 lg:hidden">
            {logoUrl ? (
              <Image src={logoUrl} alt={displayName} width={20} height={20} className="size-5 shrink-0 rounded object-contain" />
            ) : (
              <Building2 className="size-4" />
            )}
            <span className="font-semibold truncate">{displayName}</span>
          </div>

          <div className="flex-1" />

          <Select
            value={selectedBranchId ?? 'all'}
            onValueChange={(v) => setSelectedBranchId(v === 'all' ? null : v)}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Todas las sucursales" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las sucursales</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <Avatar>
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="text-sm font-medium">{user.full_name}</p>
                {user.email && (
                  <p className="text-xs font-normal text-muted-foreground">
                    {user.email}
                  </p>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="size-4" />
                Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {trialDaysRemaining !== null && trialDaysRemaining !== undefined && (
          <div className={cn(
            'flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium',
            trialDaysRemaining <= 0
              ? 'bg-destructive text-destructive-foreground'
              : trialDaysRemaining <= 3
                ? 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400'
                : 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
          )}>
            {trialDaysRemaining <= 0
              ? 'Tu período de prueba ha expirado. Actualizá tu plan para continuar.'
              : `Prueba gratuita: ${trialDaysRemaining} día${trialDaysRemaining === 1 ? '' : 's'} restante${trialDaysRemaining === 1 ? '' : 's'}.`}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
