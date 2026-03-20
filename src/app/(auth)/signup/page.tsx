"use client"

import { useActionState, useEffect, useState, useCallback } from "react"
import { signupWithOrg, checkSlugAvailability } from "@/lib/actions/signup"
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
import { Loader2, CheckCircle2, XCircle, Scissors, Stethoscope, UtensilsCrossed } from "lucide-react"
import Link from "next/link"

type SignupState = {
  error?: string
  success?: boolean
} | null

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export default function SignupPage() {
  const [state, formAction, isPending] = useActionState<SignupState, FormData>(
    signupWithOrg,
    null
  )
  const [orgName, setOrgName] = useState("")
  const [slug, setSlug] = useState("")
  const [slugManual, setSlugManual] = useState(false)
  const [slugStatus, setSlugStatus] = useState<"idle" | "checking" | "available" | "taken">("idle")
  const [vertical, setVertical] = useState("barbershop")

  // Auto-generate slug from org name
  useEffect(() => {
    if (!slugManual) {
      setSlug(slugify(orgName))
    }
  }, [orgName, slugManual])

  // Debounced slug check
  useEffect(() => {
    if (slug.length < 3) {
      setSlugStatus("idle")
      return
    }
    setSlugStatus("checking")
    const timer = setTimeout(async () => {
      const available = await checkSlugAvailability(slug)
      setSlugStatus(available ? "available" : "taken")
    }, 500)
    return () => clearTimeout(timer)
  }, [slug])

  const handleSlugChange = useCallback((value: string) => {
    setSlugManual(true)
    setSlug(slugify(value))
  }, [])

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-xl tracking-tight">
          Creá tu negocio en SmartHub
        </CardTitle>
        <CardDescription>
          Elegí tu producto y empezá a gestionar en menos de 2 minutos
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form action={formAction} className="space-y-4">
          {state?.error && (
            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </div>
          )}

          {/* Org name */}
          <div className="space-y-2">
            <Label htmlFor="org_name">Nombre del negocio</Label>
            <Input
              id="org_name"
              name="org_name"
              placeholder="Mi Barbería"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>

          {/* Slug */}
          <div className="space-y-2">
            <Label htmlFor="slug">URL de tu espacio</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">smarthub.app/</span>
              <div className="relative flex-1">
                <Input
                  id="slug"
                  name="slug"
                  placeholder="monaco"
                  required
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  className="pr-8"
                />
                {slugStatus === "checking" && (
                  <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 size-4 animate-spin text-muted-foreground" />
                )}
                {slugStatus === "available" && (
                  <CheckCircle2 className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-green-500" />
                )}
                {slugStatus === "taken" && (
                  <XCircle className="absolute right-2 top-1/2 -translate-y-1/2 size-4 text-destructive" />
                )}
              </div>
            </div>
            {slugStatus === "taken" && (
              <p className="text-xs text-destructive">Este slug ya está en uso.</p>
            )}
          </div>

          {/* Product selection */}
          <div className="space-y-2">
            <Label>Producto</Label>
            <input type="hidden" name="vertical" value={vertical} />
            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => setVertical("barbershop")}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  vertical === "barbershop"
                    ? "border-foreground bg-foreground/5"
                    : "border-border hover:border-foreground/30"
                }`}
              >
                <Scissors className="size-4 shrink-0" />
                <div className="flex-1">
                  <span className="text-sm font-medium">Barber.OS</span>
                  <p className="text-xs text-muted-foreground">Gestión integral para barberías</p>
                </div>
              </button>
              <button
                type="button"
                disabled
                className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-left opacity-40 cursor-not-allowed"
              >
                <Stethoscope className="size-4 shrink-0" />
                <div className="flex-1">
                  <span className="text-sm font-medium">Clinic.OS</span>
                  <p className="text-xs text-muted-foreground">Próximamente</p>
                </div>
              </button>
              <button
                type="button"
                disabled
                className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-left opacity-40 cursor-not-allowed"
              >
                <UtensilsCrossed className="size-4 shrink-0" />
                <div className="flex-1">
                  <span className="text-sm font-medium">Resto.OS</span>
                  <p className="text-xs text-muted-foreground">Próximamente</p>
                </div>
              </button>
            </div>
          </div>

          <div className="border-t pt-4 space-y-4">
            <p className="text-sm font-medium text-muted-foreground">Tu cuenta de administrador</p>

            {/* Owner name */}
            <div className="space-y-2">
              <Label htmlFor="owner_name">Tu nombre</Label>
              <Input
                id="owner_name"
                name="owner_name"
                placeholder="Juan Pérez"
                required
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="juan@monaco.com"
                autoComplete="email"
                required
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>
          </div>

          {/* Hidden timezone */}
          <input type="hidden" name="timezone" value={Intl.DateTimeFormat().resolvedOptions().timeZone} />

          <Button
            type="submit"
            className="w-full"
            disabled={isPending || slugStatus === "taken"}
          >
            {isPending && <Loader2 className="size-4 animate-spin" />}
            Crear mi negocio
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tenés cuenta?{" "}
            <Link href="/login" className="underline underline-offset-4 hover:text-foreground">
              Iniciá sesión
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
