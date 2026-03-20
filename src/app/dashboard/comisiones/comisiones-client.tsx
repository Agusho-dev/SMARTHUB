'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  upsertCommissionRule,
  toggleCommissionRule,
  deleteCommissionRule,
} from '@/lib/actions/commission-rules'
import type { CommissionType } from '@/lib/types/database'

interface RuleRow {
  id: string
  name: string
  priority: number
  staff_id: string | null
  service_id: string | null
  branch_id: string | null
  commission_type: CommissionType
  commission_value: number
  valid_from: string | null
  valid_until: string | null
  is_active: boolean
  staff: { id: string; full_name: string } | null
  service: { id: string; name: string } | null
  branch: { id: string; name: string } | null
}

interface ComisionesClientProps {
  branches: { id: string; name: string }[]
  staff: { id: string; full_name: string; branch_id: string }[]
  services: { id: string; name: string }[]
  initialRules: RuleRow[]
}

const emptyForm = {
  id: '',
  name: '',
  priority: '10',
  staff_id: '',
  service_id: '',
  branch_id: '',
  commission_type: 'percentage' as CommissionType,
  commission_value: '',
  valid_from: '',
  valid_until: '',
}

export function ComisionesClient({ branches, staff, services, initialRules }: ComisionesClientProps) {
  const [rules, setRules] = useState(initialRules)
  const [isPending, startTransition] = useTransition()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [filterBranch, setFilterBranch] = useState<string>('all')

  const filteredRules = filterBranch === 'all'
    ? rules
    : rules.filter(r => r.branch_id === filterBranch || r.branch_id === null)

  function openCreate() {
    setForm(emptyForm)
    setDialogOpen(true)
  }

  function openEdit(rule: RuleRow) {
    setForm({
      id: rule.id,
      name: rule.name,
      priority: String(rule.priority),
      staff_id: rule.staff_id ?? '',
      service_id: rule.service_id ?? '',
      branch_id: rule.branch_id ?? '',
      commission_type: rule.commission_type,
      commission_value: String(rule.commission_value),
      valid_from: rule.valid_from?.slice(0, 10) ?? '',
      valid_until: rule.valid_until?.slice(0, 10) ?? '',
    })
    setDialogOpen(true)
  }

  function handleSubmit() {
    const fd = new FormData()
    if (form.id) fd.set('id', form.id)
    fd.set('name', form.name)
    fd.set('priority', form.priority)
    fd.set('staff_id', form.staff_id)
    fd.set('service_id', form.service_id)
    fd.set('branch_id', form.branch_id)
    fd.set('commission_type', form.commission_type)
    fd.set('commission_value', form.commission_value)
    fd.set('valid_from', form.valid_from)
    fd.set('valid_until', form.valid_until)

    startTransition(async () => {
      const res = await upsertCommissionRule(fd)
      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success(form.id ? 'Regla actualizada' : 'Regla creada')
        setDialogOpen(false)
        // Refresh — re-fetch via revalidation will update on next navigation,
        // optimistically update local state
        if (form.id) {
          setRules(prev => prev.map(r => r.id === form.id ? {
            ...r,
            name: form.name,
            priority: parseInt(form.priority),
            staff_id: form.staff_id || null,
            service_id: form.service_id || null,
            branch_id: form.branch_id || null,
            commission_type: form.commission_type,
            commission_value: parseFloat(form.commission_value),
            valid_from: form.valid_from || null,
            valid_until: form.valid_until || null,
            staff: form.staff_id ? staff.find(s => s.id === form.staff_id) ? { id: form.staff_id, full_name: staff.find(s => s.id === form.staff_id)!.full_name } : r.staff : null,
            service: form.service_id ? services.find(s => s.id === form.service_id) ? { id: form.service_id, name: services.find(s => s.id === form.service_id)!.name } : r.service : null,
            branch: form.branch_id ? branches.find(b => b.id === form.branch_id) ? { id: form.branch_id, name: branches.find(b => b.id === form.branch_id)!.name } : r.branch : null,
          } : r))
        }
      }
    })
  }

  function handleToggle(id: string, current: boolean) {
    startTransition(async () => {
      const res = await toggleCommissionRule(id, !current)
      if (res.error) {
        toast.error(res.error)
      } else {
        setRules(prev => prev.map(r => r.id === id ? { ...r, is_active: !current } : r))
      }
    })
  }

  function handleDelete() {
    if (!deleteId) return
    startTransition(async () => {
      const res = await deleteCommissionRule(deleteId)
      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success('Regla eliminada')
        setRules(prev => prev.filter(r => r.id !== deleteId))
        setDeleteId(null)
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reglas de Comisiones</h1>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          Nueva regla
        </Button>
      </div>

      {branches.length > 1 && (
        <Select value={filterBranch} onValueChange={setFilterBranch}>
          <SelectTrigger className="w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las sucursales</SelectItem>
            {branches.map(b => (
              <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className={isPending ? 'pointer-events-none opacity-50' : ''}>
        {filteredRules.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card p-12 text-center text-muted-foreground">
            <p className="text-lg font-medium">Sin reglas de comisiones</p>
            <p className="text-sm">Creá una regla para personalizar las comisiones de tu equipo.</p>
          </div>
        ) : (
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Barbero</TableHead>
                  <TableHead>Servicio</TableHead>
                  <TableHead>Sucursal</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Activa</TableHead>
                  <TableHead className="w-[100px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRules.map(rule => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-mono">{rule.priority}</TableCell>
                    <TableCell className="font-medium">{rule.name}</TableCell>
                    <TableCell>{rule.staff?.full_name ?? 'Todos'}</TableCell>
                    <TableCell>{rule.service?.name ?? 'Todos'}</TableCell>
                    <TableCell>{rule.branch?.name ?? 'Todas'}</TableCell>
                    <TableCell>{rule.commission_type === 'percentage' ? 'Porcentaje' : 'Monto fijo'}</TableCell>
                    <TableCell>
                      {rule.commission_type === 'percentage'
                        ? `${rule.commission_value}%`
                        : `$${rule.commission_value.toLocaleString()}`}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={rule.is_active}
                        onCheckedChange={() => handleToggle(rule.id, rule.is_active)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(rule)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(rule.id)}>
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? 'Editar regla' : 'Nueva regla de comisión'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nombre</Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Ej: Comisión premium"
                />
              </div>
              <div className="space-y-2">
                <Label>Prioridad</Label>
                <Input
                  type="number"
                  value={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                  min={1}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Barbero</Label>
                <Select value={form.staff_id || '__all'} onValueChange={v => setForm(f => ({ ...f, staff_id: v === '__all' ? '' : v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all">Todos</SelectItem>
                    {staff.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Servicio</Label>
                <Select value={form.service_id || '__all'} onValueChange={v => setForm(f => ({ ...f, service_id: v === '__all' ? '' : v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all">Todos</SelectItem>
                    {services.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Sucursal</Label>
                <Select value={form.branch_id || '__all'} onValueChange={v => setForm(f => ({ ...f, branch_id: v === '__all' ? '' : v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all">Todas</SelectItem>
                    {branches.map(b => (
                      <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tipo de comisión</Label>
                <Select value={form.commission_type} onValueChange={v => setForm(f => ({ ...f, commission_type: v as CommissionType }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Porcentaje (%)</SelectItem>
                    <SelectItem value="fixed_amount">Monto fijo ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Valor</Label>
                <Input
                  type="number"
                  value={form.commission_value}
                  onChange={e => setForm(f => ({ ...f, commission_value: e.target.value }))}
                  placeholder={form.commission_type === 'percentage' ? '0-100' : 'Monto'}
                  min={0}
                  max={form.commission_type === 'percentage' ? 100 : undefined}
                  step={form.commission_type === 'percentage' ? 1 : 0.01}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Válida desde (opcional)</Label>
                <Input
                  type="date"
                  value={form.valid_from}
                  onChange={e => setForm(f => ({ ...f, valid_from: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Válida hasta (opcional)</Label>
                <Input
                  type="date"
                  value={form.valid_until}
                  onChange={e => setForm(f => ({ ...f, valid_until: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={isPending || !form.name || !form.commission_value}>
              {isPending ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Crear regla'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar regla?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. La regla será eliminada permanentemente.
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
    </div>
  )
}
