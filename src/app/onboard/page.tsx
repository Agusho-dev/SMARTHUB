"use client"

import { useEffect, useState, useActionState } from "react"
import { useRouter } from "next/navigation"
import {
  getOnboardOrg,
  createBranch,
  inviteStaff,
  completeOnboarding,
} from "@/lib/actions/onboard"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Plus, Trash2, Building2, Users, CheckCircle } from "lucide-react"

type StepId = "branch" | "team" | "done"

interface StaffRow {
  name: string
  role: string
}

export default function OnboardPage() {
  const router = useRouter()
  const [step, setStep] = useState<StepId>("branch")
  const [orgName, setOrgName] = useState("")
  const [loading, setLoading] = useState(true)

  // Branch step
  const [branchState, branchAction, branchPending] = useActionState<
    { error?: string; success?: boolean; branchId?: string } | null,
    FormData
  >(createBranch, null)

  // Team step
  const [staffRows, setStaffRows] = useState<StaffRow[]>([
    { name: "", role: "barber" },
    { name: "", role: "barber" },
  ])
  const [teamState, teamAction, teamPending] = useActionState<
    { error?: string; success?: boolean; count?: number } | null,
    FormData
  >(inviteStaff, null)

  // Load onboarding context
  useEffect(() => {
    getOnboardOrg().then((ctx) => {
      if (!ctx) {
        router.push("/signup")
        return
      }
      setOrgName(ctx.owner_name ? `${ctx.org_slug}` : "tu negocio")
      setLoading(false)
    })
  }, [router])

  // Advance steps on success
  useEffect(() => {
    if (branchState?.success) setStep("team")
  }, [branchState])

  useEffect(() => {
    if (teamState?.success) setStep("done")
  }, [teamState])

  const addStaffRow = () => setStaffRows((prev) => [...prev, { name: "", role: "barber" }])
  const removeStaffRow = (i: number) => setStaffRows((prev) => prev.filter((_, idx) => idx !== i))
  const updateStaffRow = (i: number, field: keyof StaffRow, value: string) =>
    setStaffRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)))

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4">
      {/* Progress */}
      <div className="mb-8 flex items-center gap-3">
        {(["branch", "team", "done"] as StepId[]).map((s, i) => (
          <div key={s} className="flex items-center gap-3">
            <div
              className={`flex size-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                step === s
                  ? "bg-foreground text-background"
                  : (["branch", "team", "done"].indexOf(step) > i
                    ? "bg-foreground/20 text-foreground"
                    : "bg-muted text-muted-foreground")
              }`}
            >
              {["branch", "team", "done"].indexOf(step) > i ? "✓" : i + 1}
            </div>
            {i < 2 && <div className="h-px w-8 bg-muted" />}
          </div>
        ))}
      </div>

      {/* Step 1: Branch */}
      {step === "branch" && (
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full border border-muted-foreground/25">
              <Building2 className="size-5" />
            </div>
            <CardTitle>Tu primera sucursal</CardTitle>
            <CardDescription>
              Configurá la sucursal principal de {orgName}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={branchAction} className="space-y-4">
              {branchState?.error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {branchState.error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="name">Nombre de la sucursal</Label>
                <Input id="name" name="name" placeholder="Sede Central" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Dirección (opcional)</Label>
                <Input id="address" name="address" placeholder="Av. Corrientes 1234, CABA" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono (opcional)</Label>
                <Input id="phone" name="phone" placeholder="+54 11 1234-5678" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="open_time">Apertura</Label>
                  <Input id="open_time" name="open_time" type="time" defaultValue="09:00" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="close_time">Cierre</Label>
                  <Input id="close_time" name="close_time" type="time" defaultValue="20:00" />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={branchPending}>
                {branchPending && <Loader2 className="size-4 animate-spin" />}
                Crear sucursal
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Team */}
      {step === "team" && (
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full border border-muted-foreground/25">
              <Users className="size-5" />
            </div>
            <CardTitle>Agregá tu equipo</CardTitle>
            <CardDescription>
              Podés agregar barberos ahora o hacerlo después desde el dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={(formData) => {
                // Inject staff rows into FormData
                const fd = new FormData()
                for (const row of staffRows) {
                  fd.append("staff_name", row.name)
                  fd.append("staff_role", row.role)
                }
                teamAction(fd)
              }}
              className="space-y-4"
            >
              {teamState?.error && (
                <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {teamState.error}
                </div>
              )}

              <div className="space-y-3">
                {staffRows.map((row, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      placeholder="Nombre completo"
                      value={row.name}
                      onChange={(e) => updateStaffRow(i, "name", e.target.value)}
                      className="flex-1"
                    />
                    <Select
                      value={row.role}
                      onValueChange={(v) => updateStaffRow(i, "role", v)}
                    >
                      <SelectTrigger className="w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="barber">Barbero</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="receptionist">Recepción</SelectItem>
                      </SelectContent>
                    </Select>
                    {staffRows.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeStaffRow(i)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={addStaffRow}
              >
                <Plus className="size-4" />
                Agregar otro
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1"
                  onClick={() => setStep("done")}
                >
                  Omitir
                </Button>
                <Button type="submit" className="flex-1" disabled={teamPending}>
                  {teamPending && <Loader2 className="size-4 animate-spin" />}
                  Guardar equipo
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Done */}
      {step === "done" && (
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full border border-green-500/25 bg-green-500/10">
              <CheckCircle className="size-5 text-green-500" />
            </div>
            <CardTitle>¡Todo listo!</CardTitle>
            <CardDescription>
              Tu organización está configurada. Iniciá sesión para acceder al dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={completeOnboarding}>
              <Button type="submit" className="w-full">
                Ir al dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
