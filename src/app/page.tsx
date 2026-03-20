"use client"

import Link from "next/link"
import { useRef } from "react"
import {
  motion,
  useScroll,
  useTransform,
  useInView,
} from "framer-motion"
import {
  ArrowRight,
  Monitor,
  Users,
  BarChart3,
  CalendarCheck,
  Star,
  ShieldCheck,
  DollarSign,
  Gift,
  Clock,
  MessageCircle,
  FileX,
  XCircle,
  CheckCircle2,
  ListOrdered,
  Wallet,
  Package,
  ClipboardList,
  TrendingUp,
  UserCheck,
  Check,
  Sparkles,
  ScanFace,
  ChevronRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

/* ─── Logo SVG Components ─── */

function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} fill="currentColor">
      {/* b */}
      <path d="M2 2 L2 58 L2 58 Q2 58 2 58 L14 58 Q28 58 28 44 Q28 34 20 32 Q28 30 28 22 Q28 8 14 8 L14 2 Z M14 12 Q20 12 20 22 Q20 28 14 28 L14 12 Z M14 36 Q22 36 22 44 Q22 52 14 52 L14 36 Z" />
      {/* o */}
      <path d="M52 20 Q52 8 40 8 Q28 8 28 20 L28 46 Q28 58 40 58 Q52 58 52 46 Z M40 14 Q44 14 44 20 L44 46 Q44 52 40 52 Q36 52 36 46 L36 20 Q36 14 40 14 Z" />
      {/* s */}
      <path d="M76 8 L56 8 L56 30 Q56 38 64 38 L68 38 Q72 38 72 42 Q72 52 64 52 L56 52 L56 58 L68 58 Q80 58 80 46 Q80 38 72 38 L64 38 Q60 38 60 34 L60 14 L76 14 Z" />
    </svg>
  )
}

function LogoWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-[200] tracking-[-0.02em] ${className}`}>
      barber<span className="font-[400]">OS</span>
    </span>
  )
}

/* ─── Animated Section Wrapper ─── */

function AnimatedSection({
  children,
  className = "",
  delay = 0,
  id,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
  id?: string
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-80px" })
  return (
    <motion.section
      ref={ref}
      id={id}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.section>
  )
}

/* ─── Data ─── */

const trustBadges = [
  { icon: ShieldCheck, label: "Cifrado SSL" },
  { icon: MessageCircle, label: "Soporte en español" },
  { icon: Clock, label: "Setup en 10 min" },
  { icon: FileX, label: "Sin contratos" },
]

const painPoints = [
  "Calculás comisiones a mano y siempre hay discusiones",
  "No sabés cuánto facturaste hasta que cerrás la caja",
  "No tenés forma de saber qué clientes dejaron de venir",
  "No sabés quién llegó tarde ni quién merece un bono",
  "Los clientes esperan sin saber cuánto falta y se van",
  "No tenés datos reales para tomar decisiones",
]

const solutions = [
  "Comisiones calculadas automáticamente",
  "Facturación en tiempo real por sucursal",
  "CRM con retención y clientes en riesgo",
  "Asistencia facial + métricas de rendimiento",
  "Cola digital con check-in por tablet",
  "Estadísticas de ocupación y crecimiento",
]

const bentoFeatures = [
  {
    icon: ListOrdered,
    title: "Cola digital",
    desc: "Check-in en tablet. Tus clientes saben su turno.",
    size: "col-span-1",
    accent: "from-blue-500/20 to-blue-600/5",
    iconColor: "text-blue-400",
  },
  {
    icon: ScanFace,
    title: "Reconocimiento facial",
    desc: "El sistema reconoce al cliente y carga su historial.",
    size: "col-span-1 md:col-span-2",
    accent: "from-violet-500/20 to-violet-600/5",
    iconColor: "text-violet-400",
  },
  {
    icon: DollarSign,
    title: "Facturación total",
    desc: "Cada corte, cada producto, cada peso bajo control.",
    size: "col-span-1 md:col-span-2",
    accent: "from-emerald-500/20 to-emerald-600/5",
    iconColor: "text-emerald-400",
  },
  {
    icon: ClipboardList,
    title: "Comisiones automáticas",
    desc: "Porcentaje o fijo por barbero, servicio o sucursal.",
    size: "col-span-1",
    accent: "from-amber-500/20 to-amber-600/5",
    iconColor: "text-amber-400",
  },
  {
    icon: CalendarCheck,
    title: "Asistencia",
    desc: "Quién llegó, quién tarde, quién faltó.",
    size: "col-span-1",
    accent: "from-cyan-500/20 to-cyan-600/5",
    iconColor: "text-cyan-400",
  },
  {
    icon: Users,
    title: "CRM integrado",
    desc: "Frecuencia, gasto, últimos servicios. Todo en un lugar.",
    size: "col-span-1",
    accent: "from-pink-500/20 to-pink-600/5",
    iconColor: "text-pink-400",
  },
  {
    icon: Gift,
    title: "Fidelización",
    desc: "Puntos por visita, canjes automáticos. El cliente vuelve.",
    size: "col-span-1",
    accent: "from-orange-500/20 to-orange-600/5",
    iconColor: "text-orange-400",
  },
  {
    icon: Wallet,
    title: "Gestión de sueldos",
    desc: "Fijo + comisión + bonos + descuentos. Liquidación automática.",
    size: "col-span-1 md:col-span-2",
    accent: "from-teal-500/20 to-teal-600/5",
    iconColor: "text-teal-400",
  },
  {
    icon: Package,
    title: "Venta de productos",
    desc: "Vendé durante el corte. La comisión se calcula sola.",
    size: "col-span-1",
    accent: "from-rose-500/20 to-rose-600/5",
    iconColor: "text-rose-400",
  },
  {
    icon: BarChart3,
    title: "Estadísticas",
    desc: "Ocupación, crecimiento y tendencias mes a mes.",
    size: "col-span-1",
    accent: "from-indigo-500/20 to-indigo-600/5",
    iconColor: "text-indigo-400",
  },
  {
    icon: Star,
    title: "Reviews",
    desc: "Calificaciones post-visita. Las malas te llegan a vos, no a Google.",
    size: "col-span-1",
    accent: "from-yellow-500/20 to-yellow-600/5",
    iconColor: "text-yellow-400",
  },
  {
    icon: TrendingUp,
    title: "Retención",
    desc: "Detectá clientes que dejaron de venir antes de que sea tarde.",
    size: "col-span-1 md:col-span-2",
    accent: "from-lime-500/20 to-lime-600/5",
    iconColor: "text-lime-400",
  },
]

const steps = [
  {
    n: "01",
    title: "Creá tu cuenta",
    desc: "Email, nombre de tu barbería, servicios. Listo.",
  },
  {
    n: "02",
    title: "Sumá a tu equipo",
    desc: "PIN de 4 dígitos. Sin apps. Sin descargas.",
  },
  {
    n: "03",
    title: "Empezá a facturar",
    desc: "Check-in, atención, dashboard. Todo conectado.",
  },
]

const plans = [
  {
    name: "Básico",
    price: "$29",
    period: "/mes",
    desc: "1 barbería, equipo chico",
    highlight: false,
    cta: "Empezar gratis",
    href: "/signup?vertical=barbershop&plan=basic",
    limits: ["1 sucursal", "Hasta 5 barberos", "Hasta 20 servicios"],
    features: [
      "Cola digital",
      "Check-in clientes",
      "Estadísticas básicas",
      "Gestión de equipo",
    ],
    locked: [
      "Estadísticas avanzadas",
      "Fidelización",
      "Comisiones",
      "Sueldos",
      "Productos",
      "Reconocimiento facial",
    ],
  },
  {
    name: "Pro",
    price: "$79",
    period: "/mes",
    desc: "Barberías en crecimiento",
    highlight: true,
    cta: "Empezar gratis",
    href: "/signup?vertical=barbershop&plan=pro",
    limits: ["Hasta 3 sucursales", "Hasta 15 barberos", "Hasta 50 servicios"],
    features: [
      "Todo lo del Básico",
      "Estadísticas avanzadas",
      "Fidelización",
      "Comisiones automáticas",
      "Gestión de sueldos",
      "Venta de productos",
      "Reconocimiento facial",
      "Sistema disciplinario",
    ],
    locked: ["Campos personalizados", "Branding propio", "Acceso API"],
  },
  {
    name: "Enterprise",
    price: "$199",
    period: "/mes",
    desc: "Cadenas y franquicias",
    highlight: false,
    cta: "Contactar ventas",
    href: "/signup?vertical=barbershop&plan=enterprise",
    limits: ["Sucursales ilimitadas", "Barberos ilimitados", "Servicios ilimitados"],
    features: [
      "Todo lo del Pro",
      "Campos personalizados",
      "Branding propio",
      "Acceso API",
      "Soporte prioritario",
    ],
    locked: [],
  },
]

const faqs = [
  {
    q: "¿Necesito instalar algo?",
    a: "No. Barber.OS funciona 100% en el navegador. Solo necesitás una tablet para el check-in.",
  },
  {
    q: "¿Mis barberos necesitan una app?",
    a: "No. Acceden con un PIN de 4 dígitos desde cualquier celular o tablet.",
  },
  {
    q: "¿Puedo probar antes de pagar?",
    a: "Sí. 14 días gratis con todas las funciones del plan Pro. Sin tarjeta.",
  },
  {
    q: "¿Qué pasa si tengo más de una sucursal?",
    a: "Pro soporta hasta 3. Enterprise no tiene límite.",
  },
  {
    q: "¿Mis datos están seguros?",
    a: "Sí. Postgres con Row Level Security, cookies firmadas y cifrado SSL.",
  },
  {
    q: "¿Puedo cambiar de plan después?",
    a: "Sí, podés subir o bajar en cualquier momento desde el dashboard.",
  },
]

/* ─── Animated Counter ─── */

function AnimatedStat({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })

  return (
    <div ref={ref} className="flex flex-col items-center gap-1">
      <motion.span
        className="text-4xl font-bold tracking-tight md:text-5xl"
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ duration: 0.5 }}
      >
        {isInView ? (
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {value}{suffix}
          </motion.span>
        ) : (
          "0"
        )}
      </motion.span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  )
}

/* ─── Page ─── */

export default function HomePage() {
  const heroRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  })
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])
  const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95])
  const heroY = useTransform(scrollYProgress, [0, 0.5], [0, 60])

  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground overflow-x-hidden">
      {/* Background gradient orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="landing-orb-1 absolute -top-[40%] left-[20%] h-[80vh] w-[80vh] rounded-full bg-blue-500/[0.03] blur-[120px]" />
        <div className="landing-orb-2 absolute top-[30%] -right-[20%] h-[60vh] w-[60vh] rounded-full bg-violet-500/[0.04] blur-[120px]" />
        <div className="landing-orb-3 absolute -bottom-[20%] left-[40%] h-[70vh] w-[70vh] rounded-full bg-emerald-500/[0.03] blur-[120px]" />
      </div>

      {/* ─── Nav ─── */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-50 flex items-center justify-between border-b border-white/[0.06] bg-background/60 px-6 py-3 backdrop-blur-xl lg:px-12"
      >
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-white/10">
            <span className="text-sm font-bold tracking-tighter">bos</span>
          </div>
          <LogoWordmark className="text-lg" />
        </Link>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login">Iniciar sesion</Link>
          </Button>
          <Button size="sm" className="group" asChild>
            <Link href="/signup?vertical=barbershop">
              Empezar gratis
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </motion.header>

      <main className="relative flex flex-1 flex-col">
        {/* ─── Hero ─── */}
        <motion.section
          ref={heroRef}
          style={{ opacity: heroOpacity, scale: heroScale, y: heroY }}
          className="relative flex flex-col items-center gap-8 px-6 pt-24 pb-20 text-center lg:pt-32 lg:pb-24"
        >
          {/* Radial glow behind logo */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[500px] w-[800px] bg-gradient-radial from-white/[0.04] to-transparent pointer-events-none" />

          {/* Animated badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <Badge variant="outline" className="gap-2 border-white/10 bg-white/5 px-4 py-1.5 text-sm font-normal text-muted-foreground backdrop-blur-sm">
              <Sparkles className="size-3.5 text-amber-400" />
              14 dias gratis — sin tarjeta de credito
            </Badge>
          </motion.div>

          {/* Logo reveal animation */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            {/* Large "bos" mark */}
            <div className="flex items-center justify-center gap-4">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="flex size-20 items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm md:size-24"
              >
                <span className="text-3xl font-bold tracking-[-0.05em] md:text-4xl">bos</span>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <LogoWordmark className="text-5xl md:text-7xl" />
              </motion.div>
            </div>
          </motion.div>

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7 }}
            className="max-w-3xl space-y-4"
          >
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              El sistema operativo de{" "}
              <span className="landing-gradient-text">tu barberia</span>
            </h1>
            <p className="mx-auto max-w-xl text-base text-muted-foreground lg:text-lg">
              Controla tu equipo, tus finanzas y tus clientes desde un solo lugar.
              En tiempo real. Desde cualquier dispositivo.
            </p>
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.9 }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <Button size="lg" className="group h-12 px-8 text-base" asChild>
              <Link href="/signup?vertical=barbershop">
                Empezar gratis
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-8 text-base border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/10" asChild>
              <Link href="#funciones">
                Ver funciones
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </motion.div>

          {/* Live metrics - floating pills */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.2 }}
            className="flex flex-wrap items-center justify-center gap-3 pt-4"
          >
            {[
              { label: "32 cortes hoy", color: "bg-emerald-400" },
              { label: "$4,800 facturado", color: "bg-blue-400" },
              { label: "4.8★ promedio", color: "bg-amber-400" },
            ].map((m, i) => (
              <motion.div
                key={m.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 1.3 + i * 0.15 }}
                className="landing-float-pill flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm backdrop-blur-sm"
                style={{ animationDelay: `${i * 2}s` }}
              >
                <span className={`size-2 rounded-full ${m.color} landing-pulse-dot`} />
                <span className="text-muted-foreground">{m.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </motion.section>

        {/* ─── Trust Bar ─── */}
        <AnimatedSection className="border-y border-white/[0.06] bg-white/[0.02]">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-8 px-6 py-5 lg:gap-14">
            {trustBadges.map((b, i) => (
              <motion.div
                key={b.label}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <b.icon className="size-4 text-white/40" />
                {b.label}
              </motion.div>
            ))}
          </div>
        </AnimatedSection>

        {/* ─── Stats ─── */}
        <AnimatedSection className="mx-auto w-full max-w-4xl px-6 py-20">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <AnimatedStat value={500} suffix="+" label="Barberías activas" />
            <AnimatedStat value={12} suffix="K" label="Cortes registrados" />
            <AnimatedStat value={98} suffix="%" label="Uptime garantizado" />
            <AnimatedStat value={4.9} suffix="★" label="Satisfacción" />
          </div>
        </AnimatedSection>

        {/* ─── Problem vs. Solution ─── */}
        <AnimatedSection className="mx-auto w-full max-w-6xl px-6 pb-20">
          <h2 className="mb-3 text-center text-3xl font-bold tracking-tight sm:text-4xl">
            ¿Te suena familiar?
          </h2>
          <p className="mx-auto mb-12 max-w-xl text-center text-muted-foreground">
            Si gestionas tu barberia con libretas o Excel, esto va a resonar.
          </p>

          <div className="grid gap-6 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="group rounded-2xl border border-red-500/10 bg-gradient-to-br from-red-500/[0.06] to-transparent p-8 transition-colors hover:border-red-500/20"
            >
              <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold text-red-400">
                <XCircle className="size-5" />
                Sin sistema
              </h3>
              <ul className="space-y-3.5">
                {painPoints.map((p, i) => (
                  <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                    <XCircle className="mt-0.5 size-4 shrink-0 text-red-500/50" />
                    {p}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="group rounded-2xl border border-emerald-500/10 bg-gradient-to-br from-emerald-500/[0.06] to-transparent p-8 transition-colors hover:border-emerald-500/20"
            >
              <h3 className="mb-6 flex items-center gap-2 text-lg font-semibold text-emerald-400">
                <CheckCircle2 className="size-5" />
                Con Barber.OS
              </h3>
              <ul className="space-y-3.5">
                {solutions.map((s, i) => (
                  <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500/60" />
                    {s}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </AnimatedSection>

        {/* ─── Bento Features Grid ─── */}
        <AnimatedSection id="funciones" className="border-t border-white/[0.06] bg-white/[0.01] px-6 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-3 text-center text-3xl font-bold tracking-tight sm:text-4xl">
              Todo lo que necesitas.{" "}
              <span className="landing-gradient-text">Nada que no.</span>
            </h2>
            <p className="mx-auto mb-14 max-w-xl text-center text-muted-foreground">
              Operacion, finanzas y clientes — un solo sistema.
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {bentoFeatures.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  className={`group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-gradient-to-br ${f.accent} p-6 transition-all hover:border-white/[0.12] hover:shadow-lg hover:shadow-white/[0.02] ${f.size}`}
                >
                  <f.icon className={`mb-3 size-5 ${f.iconColor} transition-transform group-hover:scale-110`} />
                  <h4 className="mb-1 text-sm font-semibold">{f.title}</h4>
                  <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                  {/* Hover glow */}
                  <div className="absolute inset-0 -z-10 opacity-0 transition-opacity group-hover:opacity-100 bg-gradient-to-br from-white/[0.02] to-transparent" />
                </motion.div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* ─── How It Works ─── */}
        <AnimatedSection id="como-funciona" className="mx-auto w-full max-w-5xl px-6 py-20 lg:py-28">
          <h2 className="mb-3 text-center text-3xl font-bold tracking-tight sm:text-4xl">
            Arranca en 10 minutos
          </h2>
          <p className="mx-auto mb-14 max-w-md text-center text-muted-foreground">
            Sin tecnicos. Sin contratos. Sin tarjeta.
          </p>

          <div className="relative grid gap-8 sm:grid-cols-3">
            {/* Connecting line */}
            <div className="absolute top-7 left-[16.5%] right-[16.5%] hidden h-px bg-gradient-to-r from-transparent via-white/10 to-transparent sm:block" />

            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="relative flex flex-col items-center gap-4 text-center"
              >
                <div className="relative flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-lg font-bold tabular-nums backdrop-blur-sm">
                  {s.n}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/[0.05] to-transparent" />
                </div>
                <h3 className="text-base font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-12 flex justify-center"
          >
            <Button size="lg" className="group h-12 px-8 text-base" asChild>
              <Link href="/signup?vertical=barbershop">
                Crear mi cuenta gratis
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </motion.div>
        </AnimatedSection>

        {/* ─── Pricing ─── */}
        <AnimatedSection id="precios" className="border-t border-white/[0.06] bg-white/[0.01] px-6 py-20 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-3 text-center text-3xl font-bold tracking-tight sm:text-4xl">
              Planes simples, sin sorpresas
            </h2>
            <p className="mx-auto mb-14 max-w-md text-center text-muted-foreground">
              14 dias gratis en todos los planes. Sin tarjeta.
            </p>

            <div className="grid gap-6 lg:grid-cols-3">
              {plans.map((plan, i) => (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`relative flex flex-col rounded-2xl border p-8 transition-all hover:shadow-lg ${
                    plan.highlight
                      ? "border-white/20 bg-gradient-to-b from-white/[0.06] to-white/[0.02] shadow-lg shadow-white/[0.03]"
                      : "border-white/[0.06] bg-white/[0.02] hover:border-white/10"
                  }`}
                >
                  {plan.highlight && (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white text-black hover:bg-white/90">
                      Mas popular
                    </Badge>
                  )}

                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.desc}</p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight">{plan.price}</span>
                    <span className="text-sm text-muted-foreground">{plan.period}</span>
                  </div>

                  <div className="mt-6 space-y-1.5">
                    {plan.limits.map((l) => (
                      <p key={l} className="text-sm font-medium text-muted-foreground">{l}</p>
                    ))}
                  </div>

                  <div className="mt-6 border-t border-white/[0.06] pt-6">
                    <ul className="space-y-2.5">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm">
                          <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                          {f}
                        </li>
                      ))}
                      {plan.locked.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm text-muted-foreground/30">
                          <XCircle className="mt-0.5 size-4 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto pt-8">
                    <Button
                      className={`w-full ${plan.highlight ? "bg-white text-black hover:bg-white/90" : ""}`}
                      variant={plan.highlight ? "default" : "outline"}
                      asChild
                    >
                      <Link href={plan.href}>{plan.cta}</Link>
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>

            <p className="mt-8 text-center text-sm text-muted-foreground">
              Precios por organizacion. Todo tu equipo accede sin costo extra.
            </p>
          </div>
        </AnimatedSection>

        {/* ─── FAQ ─── */}
        <AnimatedSection className="mx-auto w-full max-w-3xl px-6 py-20 lg:py-28">
          <h2 className="mb-12 text-center text-3xl font-bold tracking-tight sm:text-4xl">
            Preguntas frecuentes
          </h2>

          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`} className="border-white/[0.06]">
                <AccordionTrigger className="text-base hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </AnimatedSection>

        {/* ─── Final CTA ─── */}
        <AnimatedSection className="relative border-t border-white/[0.06] overflow-hidden px-6 py-24 text-center lg:py-32">
          {/* Background glow */}
          <div className="absolute inset-0 bg-gradient-to-t from-white/[0.03] to-transparent pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[600px] rounded-full bg-white/[0.02] blur-[100px] pointer-events-none" />

          <div className="relative">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="mb-6 flex items-center justify-center gap-3"
            >
              <div className="flex size-12 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                <span className="text-lg font-bold tracking-[-0.05em]">bos</span>
              </div>
              <LogoWordmark className="text-3xl" />
            </motion.div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Tu competencia ya se digitalizo.
              <br />
              <span className="landing-gradient-text">¿Y vos?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-base text-muted-foreground lg:text-lg">
              Empeza gratis. En 10 minutos tenes tu barberia funcionando.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Button size="lg" className="group h-12 px-8 text-base" asChild>
                <Link href="/signup?vertical=barbershop">
                  Crear mi cuenta gratis
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 border-white/10 bg-white/5 hover:bg-white/10" asChild>
                <Link href="/login">Ya tengo cuenta</Link>
              </Button>
            </div>
          </div>
        </AnimatedSection>
      </main>

      {/* ─── Footer ─── */}
      <footer className="border-t border-white/[0.06] px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-6 items-center justify-center rounded-md bg-white/10">
              <span className="text-[10px] font-bold tracking-tighter">bos</span>
            </div>
            <LogoWordmark className="text-sm" />
          </div>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link href="#precios" className="transition-colors hover:text-foreground">
              Precios
            </Link>
            <Link href="#funciones" className="transition-colors hover:text-foreground">
              Funciones
            </Link>
            <Link href="#como-funciona" className="transition-colors hover:text-foreground">
              Como funciona
            </Link>
            <Link href="/login" className="transition-colors hover:text-foreground">
              Iniciar sesion
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} SmartHub
          </p>
        </div>
      </footer>
    </div>
  )
}
