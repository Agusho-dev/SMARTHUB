# SmartHub - Roadmap de Transformacion SaaS Multi-tenant

> Transformacion de Monaco Smart Barber en SmartHub (plataforma multi-tenant) con Barber.OS como primer vertical de negocio.

**Stack actual:** Next.js 16 + Supabase (PostgreSQL) + Tailwind/shadcn + Zustand
**Base de datos:** 31 tablas, 29 migraciones, RLS parcial
**Aplicacion:** 30 paginas, 24 server actions, RBAC con 89 permisos granulares

---

## Tabla de Contenidos

1. [Analisis de Deuda Tecnica](#1-analisis-de-deuda-tecnica)
2. [Estrategia Multi-tenant](#2-estrategia-multi-tenant)
3. [Esquema de Base de Datos Sugerido](#3-esquema-de-base-de-datos-sugerido)
4. [Arquitectura SmartHub Core vs Barber.OS](#4-arquitectura-smarthub-core-vs-barberos)
5. [Tiering de Funcionalidades](#5-tiering-de-funcionalidades)
6. [Estrategia de Infraestructura](#6-estrategia-de-infraestructura)
7. [Roadmap de Desarrollo por Fases](#7-roadmap-de-desarrollo-por-fases)
8. [Verificacion y Testing](#8-verificacion-y-testing)

---

## 1. Analisis de Deuda Tecnica

### 1.1 Valores Hardcodeados a Extraer

| Valor | Ubicacion | Destino |
|-------|-----------|---------|
| `'America/Argentina/Buenos_Aires'` | `src/lib/actions/attendance.ts:24`, 4 migraciones SQL | `organizations.timezone` |
| `gracePeriodMins = 0` | `src/lib/actions/attendance.ts:66` | `org_settings.grace_period_minutes` |
| `marginMinutes = 35` | `src/lib/barber-utils.ts:104` | `org_settings.shift_end_margin_minutes` |
| `18 * 60 * 60 * 1000` (18h cookie) | `src/lib/actions/auth.ts:62` | `org_settings.cookie_expiry_hours` |
| `60 * 60 * 14` (14h cookie) | `src/lib/actions/auth.ts:108` | **Inconsistencia** con linea 62 — unificar a un solo valor |
| `[1,2,3,4,5,6]` dias habiles | `src/lib/actions/settings.ts:17` | `org_settings.business_days` |
| `DETECTION_SCORE_THRESHOLD = 0.60` | `src/lib/face-recognition.ts:10` | Configurable por org |
| `MATCH_THRESHOLD = 0.45` | `src/lib/face-recognition.ts:11` | Configurable por org |
| Strings en espanol en toda la UI | Todos los `.tsx` | Sistema i18n (next-intl) |

### 1.2 Abstracciones Faltantes

1. **Sin capa de acceso a datos (Repository Pattern).** Los 24 archivos de server actions en `src/lib/actions/` llaman `supabase.from('table')` directamente. Agregar `org_id` a cada query requiere tocar cada archivo. **Solucion:** crear `OrgScopedClient` que inyecte `org_id` automaticamente en cada query.

2. **Sin capa de servicios.** La logica de comisiones en `src/lib/actions/queue.ts:158-204` esta embebida en el server action. Deberia ser un servicio independiente y testeable sin contexto HTTP.

3. **Sin patron de errores unificado.** Cada action retorna `{ error: string }` o `{ success: true }` de forma inconsistente. **Solucion:** crear tipo `ActionResult<T>`.

4. **Sin validacion de inputs.** Server actions confian en `formData.get()` sin schemas de validacion. **Solucion:** agregar Zod para validacion en la frontera del sistema.

### 1.3 Gaps de Seguridad

| # | Gap | Severidad | Ubicacion |
|---|-----|-----------|-----------|
| 1 | **RLS parcialmente deshabilitado.** `USING (true)` en visits y queue_entries permite que cualquier usuario autenticado lea/modifique datos sin restriccion de organizacion | Critica | `supabase/migrations/005_fix_rls_policies.sql` |
| 2 | **PIN en texto plano.** `staff.pin` se almacena y compara sin hash | Alta | `src/lib/actions/auth.ts:44` |
| 3 | **Sin rate limiting** en intentos de PIN ni endpoints de check-in | Alta | `src/lib/actions/auth.ts` |
| 4 | **Admin client usado extensivamente.** `createAdminClient()` bypasa todo RLS | Media | `auth.ts`, `barber.ts`, `queue.ts` |
| 5 | **Cookie de sesion sin firmar.** `barber_session` contiene JSON que podria ser forjado | Media | `src/lib/actions/auth.ts:94-109` |

---

## 2. Estrategia Multi-tenant

### Decision: Row-Level Tenancy con `org_id` + Supabase RLS

**Por que row-level y no schema-per-tenant:**

- Supabase corre una instancia PostgreSQL por proyecto. Schema-per-tenant requeriria multiples proyectos Supabase (costoso) o automatizacion compleja de schemas.
- `branch_id` ya existe en la mayoria de tablas — `org_id` se convierte en el nivel superior de la jerarquia, manteniendo la estructura existente.
- RLS es idiomatico de Supabase y ya esta parcialmente implementado.

**Jerarquia de datos:**

```
Organization (org_id)           -- "Monaco Barber Shop LLC"
  └── Branch (branch_id)        -- "Sede Centro", "Sede Norte"
       └── Staff, Queue, Visits, Clients, Services, etc.
```

**Funcion de aislamiento:**

```sql
-- Funcion cached por transaccion para evitar subqueries repetidas en RLS
CREATE OR REPLACE FUNCTION current_user_org_id()
RETURNS UUID AS $$
  SELECT org_id FROM staff WHERE auth_user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

**Cambios en tablas existentes:**

- Agregar `org_id UUID NOT NULL REFERENCES organizations(id)` a las **31 tablas** existentes
- Cambiar `clients.phone` de `UNIQUE` a `UNIQUE(org_id, phone)` (dos orgs pueden tener el mismo cliente)
- Crear indice `idx_{tabla}_org ON {tabla}(org_id)` en cada tabla para performance de RLS

**Funciones PostgreSQL a actualizar:**

| Funcion | Cambio |
|---------|--------|
| `next_queue_position(p_branch_id)` | Agregar parametro `p_org_id` |
| `on_queue_completed()` trigger | Incluir `org_id` en INSERT de visit |
| `calculate_barber_salary()` | Filtrar por `org_id` |
| `get_occurrence_count()` | Filtrar por `org_id` |
| `branch_occupancy` view | Filtrar por `org_id` |

---

## 3. Esquema de Base de Datos Sugerido

### 3.1 Nuevas Tablas del Core SmartHub

#### `organizations` — Tabla Tenant

```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,              -- URL path: "monaco-barber"
  vertical TEXT NOT NULL DEFAULT 'barber', -- 'barber', 'clinic', 'restaurant', 'salon'
  owner_user_id UUID NOT NULL REFERENCES auth.users(id),
  plan TEXT NOT NULL DEFAULT 'basic',      -- 'basic', 'pro', 'enterprise'
  status TEXT NOT NULL DEFAULT 'active',   -- 'trial', 'active', 'suspended', 'churned'
  trial_ends_at TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  locale TEXT NOT NULL DEFAULT 'es',
  currency TEXT NOT NULL DEFAULT 'ARS',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `org_settings` — Configuracion por Organizacion (reemplaza `app_settings`)

```sql
CREATE TABLE org_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
  lost_client_days INTEGER NOT NULL DEFAULT 40,
  at_risk_client_days INTEGER NOT NULL DEFAULT 25,
  business_hours_open TEXT NOT NULL DEFAULT '09:00',
  business_hours_close TEXT NOT NULL DEFAULT '21:00',
  business_days INTEGER[] NOT NULL DEFAULT '{1,2,3,4,5,6}',
  shift_end_margin_minutes INTEGER NOT NULL DEFAULT 35,
  next_client_alert_minutes INTEGER NOT NULL DEFAULT 5,
  grace_period_minutes INTEGER NOT NULL DEFAULT 0,
  cookie_expiry_hours INTEGER NOT NULL DEFAULT 18,
  vertical_config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `org_members` — Membresia Multi-organizacion

```sql
CREATE TABLE org_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  staff_id UUID REFERENCES staff(id),
  org_role TEXT NOT NULL DEFAULT 'member',  -- 'owner', 'admin', 'member'
  status TEXT NOT NULL DEFAULT 'active',    -- 'invited', 'active', 'suspended'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, user_id)
);
```

#### `subscriptions` — Integracion Stripe

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'basic',
  status TEXT NOT NULL DEFAULT 'active',    -- 'trialing', 'active', 'past_due', 'canceled'
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### `feature_flags` + `org_feature_overrides` — Sistema de Feature Flags

```sql
CREATE TABLE feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,               -- 'face_recognition', 'discipline_system'
  name TEXT NOT NULL,
  description TEXT,
  plans TEXT[] NOT NULL DEFAULT '{}',     -- ['pro', 'enterprise'] = disponible en estos planes
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE org_feature_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL REFERENCES feature_flags(key),
  enabled BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  UNIQUE(org_id, feature_key)
);
```

#### `white_label_config` — Branding por Tenant

```sql
CREATE TABLE white_label_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
  logo_url TEXT,
  favicon_url TEXT,
  primary_color TEXT DEFAULT '#000000',
  secondary_color TEXT DEFAULT '#ffffff',
  accent_color TEXT DEFAULT '#3b82f6',
  custom_domain TEXT,
  app_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3.2 Tablas para Funcionalidades Nuevas

#### `custom_field_definitions` + `custom_field_values` — Campos Personalizados por Tenant

```sql
CREATE TABLE custom_field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,              -- 'client', 'visit', 'service', 'staff'
  field_key TEXT NOT NULL,
  field_label TEXT NOT NULL,
  field_type TEXT NOT NULL,               -- 'text', 'number', 'boolean', 'select', 'date'
  options JSONB,                          -- para 'select': ["opcion1", "opcion2"]
  is_required BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, entity_type, field_key)
);

CREATE TABLE custom_field_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  field_definition_id UUID NOT NULL REFERENCES custom_field_definitions(id) ON DELETE CASCADE,
  entity_id UUID NOT NULL,                -- ID polimorfico: client_id, visit_id, etc.
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(field_definition_id, entity_id)
);
```

#### `commission_rules` — Motor de Reglas de Comision Configurable

```sql
CREATE TABLE commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,     -- menor = mayor prioridad
  -- Condiciones (NULL = wildcard, aplica a todos)
  staff_id UUID REFERENCES staff(id),
  service_id UUID REFERENCES services(id),
  branch_id UUID REFERENCES branches(id),
  -- Resultado
  commission_type TEXT NOT NULL DEFAULT 'percentage', -- 'percentage', 'fixed_amount'
  commission_value NUMERIC(10,2) NOT NULL,
  -- Vigencia
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, staff_id, service_id, branch_id)
);
```

**Estrategia de coexistencia con sistema actual:**

El motor `commission_rules` se agrega como sistema opt-in. El sistema actual de 3 niveles (`staff_service_commissions` > `services.default_commission_pct` > `staff.commission_pct`) sigue funcionando como fallback. La logica en `queue.ts` primero busca en `commission_rules`; si no hay regla activa para esa organizacion, usa el sistema legacy. Migracion gradual por organizacion.

### 3.3 Diagrama de Relaciones (Post-Transformacion)

```
organizations (tenant root)
  |
  |-- org_settings (1:1)
  |-- org_members --> auth.users (membresia multi-org)
  |-- subscriptions --> Stripe
  |-- white_label_config (1:1)
  |-- feature_flags <--> org_feature_overrides
  |-- commission_rules (motor de reglas)
  |-- custom_field_definitions --> custom_field_values
  |
  |-- branches
  |     |-- staff (team members)
  |     |     |-- roles + role_branch_scope
  |     |     |-- staff_schedules + staff_schedule_exceptions
  |     |     |-- attendance_logs
  |     |     |-- salary_configs --> salary_payments
  |     |     |-- incentive_achievements
  |     |     |-- disciplinary_events
  |     |     |-- staff_face_descriptors
  |     |
  |     |-- clients
  |     |     |-- client_points --> point_transactions
  |     |     |-- client_loyalty_state
  |     |     |-- client_face_descriptors
  |     |     |-- custom_field_values
  |     |
  |     |-- services + service_tags
  |     |-- products --> product_sales
  |     |-- queue_entries (bookings)
  |     |-- visits --> visit_photos
  |     |-- payment_accounts --> transfer_logs
  |     |-- expense_tickets + fixed_expenses
  |     |-- break_configs --> break_requests
  |     |-- incentive_rules
  |     |-- disciplinary_rules
  |     |-- rewards_config
```

---

## 4. Arquitectura SmartHub Core vs Barber.OS

### 4.1 Servicios del Core SmartHub (Compartidos por todos los verticales)

| Modulo | Archivos Actuales | Descripcion |
|--------|-------------------|-------------|
| **Auth** | `src/lib/actions/auth.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts` | Login email + PIN + contexto org |
| **RBAC** | `src/lib/permissions.ts`, `src/lib/actions/roles.ts` | Permisos core + permisos dinamicos por vertical |
| **Billing** | *Nuevo* | Stripe checkout, webhooks, portal |
| **Team** | `src/lib/actions/barber.ts` (renombrar a `team.ts`) | Gestion de personal |
| **Clients** | `src/lib/actions/clients.ts` | Gestion de clientes/pacientes/comensales |
| **Services** | `src/lib/actions/services.ts` | Catalogo de servicios |
| **Products** | `src/lib/actions/products.ts`, `src/lib/actions/sales.ts` | Inventario y ventas |
| **Finances** | `src/lib/actions/finances.ts`, `src/lib/actions/paymentAccounts.ts` | Reportes financieros |
| **Salary** | `src/lib/actions/salary.ts` | Nomina y comisiones |
| **Scheduling** | `src/lib/actions/calendar.ts` | Horarios y excepciones |
| **Attendance** | `src/lib/actions/attendance.ts` | Reloj in/out (remover timezone hardcodeado) |
| **Loyalty** | `src/lib/actions/rewards.ts` | Programa de puntos |
| **Stats** | `src/lib/actions/stats.ts` | Analitica y dashboards |
| **Settings** | `src/lib/actions/settings.ts` | Configuracion por organizacion |

### 4.2 Modulos Exclusivos de Barber.OS (Vertical de Barberia)

| Modulo | Archivos | Razon de exclusividad |
|--------|----------|----------------------|
| **Cola + Asignacion Dinamica** | `src/lib/barber-utils.ts`, `src/lib/actions/queue.ts` | Algoritmo de balanceo de carga por idle time, shift-end blocking, rotacion posicional |
| **Gestion de Descansos** | `src/lib/actions/break-requests.ts`, `src/lib/actions/breaks.ts` | Ghost queue entries para breaks, workflow de aprobacion especifico |
| **Disciplina** | `src/lib/actions/disciplinary.ts` | Consecuencias escalonadas por ausencia/tardanza con reset mensual |
| **Panel Barbero UI** | `src/app/barbero/*`, `src/components/barber/*` | Interfaz tablet optimizada para barberos |
| **Kiosko Check-in** | `src/app/(tablet)/checkin/*`, `src/components/checkin/*` | Flujo walk-in con reconocimiento facial |
| **Face Recognition** | `src/lib/face-recognition.ts` | Biometria facial (@vladmandic/face-api) |

### 4.3 Interface de Plugin Vertical

```typescript
interface VerticalPlugin {
  id: string;                              // 'barber', 'clinic', 'restaurant'
  name: string;
  permissions: Record<string, PermissionCategory>;
  routes: VerticalRoute[];
  settings: VerticalSettingSchema[];
  seedData?: (orgId: string) => Promise<void>;
  bookingType: 'queue' | 'appointment' | 'reservation';
  entityLabels: {
    provider: string;   // "Barbero" / "Doctor" / "Chef"
    client: string;     // "Cliente" / "Paciente" / "Comensal"
    service: string;    // "Servicio" / "Consulta" / "Plato"
    booking: string;    // "Turno" / "Cita" / "Reserva"
  };
}
```

Cada vertical registra su plugin en un registry central. El sistema carga permisos, rutas y configuraciones dinamicamente segun el vertical de la organizacion.

### 4.4 Estructura de Directorios Propuesta

```
src/
+-- core/                           # SmartHub Core (compartido)
|   +-- auth/
|   +-- rbac/
|   +-- billing/
|   +-- team/
|   +-- clients/
|   +-- services/
|   +-- finances/
|   +-- scheduling/
|   +-- settings/
|
+-- verticals/
|   +-- barber/                     # Barber.OS
|   |   +-- queue/                  # Cola + asignacion dinamica
|   |   +-- breaks/                 # Gestion de descansos
|   |   +-- discipline/             # Sistema disciplinario
|   |   +-- checkin/                # Kiosko de check-in
|   |   +-- barber-panel/           # UI del barbero
|   |   +-- permissions.ts          # Permisos especificos de barberia
|   |   +-- index.ts                # Registro del plugin vertical
|   |
|   +-- clinic/                     # Futuro vertical
|   +-- restaurant/                 # Futuro vertical
|   +-- registry.ts                 # Mapea vertical ID --> modulo
|
+-- app/
|   +-- [org]/                      # Routing dinamico por organizacion (path-based)
|   |   +-- dashboard/
|   |   +-- barbero/                # Rutas del vertical barber
|   |   +-- (tablet)/               # Kiosko
|   |   +-- ...
|   +-- signup/                     # Registro de nueva organizacion
|   +-- (auth)/                     # Login
|
+-- lib/
|   +-- org-context.ts              # Resolver org_id desde path param [org]
|   +-- org-scoped-client.ts        # Repository pattern thin con org_id
|   +-- types/
|       +-- database.ts             # Tipos con org_id
|
+-- stores/
    +-- branch-store.ts             # Zustand con org_id
```

### 4.5 Abstraccion de Dominio

| Concepto Actual (Barberia) | Concepto Generico (SmartHub) | Verticales que lo usan |
|---------------------------|-----------------------------|-----------------------|
| Barbero | Provider / Team Member | Todos |
| Cliente | Client / Customer | Todos |
| Turno en cola | Booking (type: queue) | Barberia |
| Cita | Booking (type: appointment) | Clinica, Salon |
| Reserva | Booking (type: reservation) | Restaurante |
| Corte de pelo | Service | Todos |
| Comision | Revenue Share | Todos |
| Sucursal | Branch / Location | Todos |

---

## 5. Tiering de Funcionalidades

### 5.1 Matriz de Features por Plan

| Feature | Basic | Pro | Enterprise |
|---------|:-----:|:---:|:----------:|
| Bookings / Cola | Si | Si | Si |
| Sucursales | 1 | 5 | Ilimitadas |
| Staff | 3 | 20 | Ilimitado |
| Comisiones | % global | Motor de reglas | Motor de reglas |
| Face recognition | - | Si | Si |
| Sistema de disciplina | - | Si | Si |
| Gestion de nomina | - | Si | Si |
| Incentivos | - | Si | Si |
| Custom fields | - | Si | Si |
| Loyalty / Rewards | Si | Si | Si |
| Reportes financieros | Basico | Completo | Completo |
| Estadisticas avanzadas | - | Si | Si |
| White-labeling | - | - | Si |
| Dominio custom | - | - | Si |
| API access | - | - | Si |
| SSO / SAML | - | - | Si |

### 5.2 Implementacion de Feature Gating

```typescript
// Middleware de verificacion de features
async function requireFeature(orgId: string, featureKey: string): Promise<boolean> {
  // 1. Verificar org_feature_overrides para override explicito
  // 2. Verificar feature_flags.plans contra el plan actual de la org
  // 3. Retornar true/false
}

// Uso en server actions
export async function someProtectedAction() {
  const orgId = await getOrgId();
  if (!await requireFeature(orgId, 'face_recognition')) {
    return { error: 'Esta funcion requiere plan Pro o superior' };
  }
  // ... logica
}
```

### 5.3 Metering y Limites

| Recurso | Como se mide | Enforcement |
|---------|-------------|-------------|
| Sucursales | `COUNT(*) FROM branches WHERE org_id = ?` | Bloquear creacion si >= limite |
| Staff | `COUNT(*) FROM staff WHERE org_id = ? AND is_active = true` | Bloquear creacion si >= limite |
| Storage | Supabase storage usage per org | Alerta + upgrade prompt |

---

## 6. Estrategia de Infraestructura

### 6.1 Stack por Fase

**Fases 1-3 (MVP Multi-tenant):**
- **Frontend:** Next.js en Vercel (deploy natural con App Router)
- **Base de datos:** Supabase Pro (PostgreSQL, Auth, Storage, Realtime)
- **Sin Docker/K8s** — innecesario a esta escala

**Fases 4-5 (Escala):**
- **Cache:** Redis (Upstash) para sesiones y feature flags
- **Webhooks:** Supabase Edge Functions para procesamiento asincrono
- **CDN:** Para assets de white-label (logos, favicons)
- **Monitoreo:** Vercel Analytics + Supabase Dashboard

### 6.2 CI/CD Pipeline

```
GitHub Push
  |
  +-- Vercel Preview Deploy (por PR)
  +-- Supabase Branch Database (por PR)
  +-- TypeScript check + ESLint + Tests
  |
  +-- Merge a main --> Deploy automatico a Staging
  |
  +-- Promocion manual --> Produccion
```

### 6.3 Ambientes

| Ambiente | Base de Datos | Deploy | Uso |
|----------|--------------|--------|-----|
| **Local** | Supabase CLI (Docker local) | `next dev` | Desarrollo |
| **Preview** | Supabase Branch DB (per-PR) | Vercel Preview | Code review |
| **Staging** | Supabase proyecto dedicado | Vercel staging slot | QA y testing |
| **Produccion** | Supabase produccion | Vercel production | Live |

### 6.4 Routing Multi-tenant (Path-based)

```
URL: smarthub.app/{org-slug}/dashboard
     smarthub.app/{org-slug}/barbero/cola
     smarthub.app/{org-slug}/checkin

Next.js App Router:
  app/[org]/dashboard/page.tsx
  app/[org]/barbero/cola/page.tsx
  app/[org]/(tablet)/checkin/page.tsx

Middleware:
  params.org --> resolve organizations.slug --> inject org_id en contexto
```

---

## 7. Roadmap de Desarrollo por Fases

### Fase 1: Foundation Multi-tenant (4-6 semanas)

**Objetivo:** Agregar `org_id` a la base de datos, crear tabla `organizations`, migrar Monaco como primer tenant.

| # | Tarea | Archivos Impactados |
|---|-------|-------------------|
| 1 | **Migration 030:** Crear `organizations`, insertar org default para Monaco, agregar `org_id` (nullable -> backfill -> NOT NULL) a las 31 tablas | `supabase/migrations/030_organizations.sql` |
| 2 | **Migration 031:** Crear `org_settings`, `org_members`, migrar datos de `app_settings` | `supabase/migrations/031_org_settings.sql` |
| 3 | Crear middleware de resolucion de org desde path param `[org]` | `src/lib/org-context.ts` (nuevo) |
| 4 | Crear `OrgScopedClient` (repository pattern thin) | `src/lib/org-scoped-client.ts` (nuevo) |
| 5 | Actualizar los 24 server actions para usar `OrgScopedClient` | `src/lib/actions/*.ts` (todos) |
| 6 | Reescribir todas las RLS policies con guard de `org_id` | `supabase/migrations/032_rls_org.sql` |
| 7 | Crear funcion `current_user_org_id()` SECURITY DEFINER | Incluido en migration 030 |
| 8 | Actualizar Zustand store con `org_id` | `src/stores/branch-store.ts` |
| 9 | Actualizar tipos TypeScript | `src/lib/types/database.ts` (33 interfaces) |

**Riesgo principal:** Cada query debe ser actualizada. Usar feature flag `MULTI_TENANT_ENABLED=false` para gatear el nuevo comportamiento durante la transicion.

### Fase 2: Aislamiento y Onboarding (3-4 semanas)

**Objetivo:** Flujo de signup, setup wizard, routing org-scoped.

| # | Tarea | Detalles |
|---|-------|---------|
| 1 | Pagina `/signup` con registro de organizacion | Crear org + owner user + branch default |
| 2 | Setup wizard | Seleccion de vertical, crear primera sucursal, invitar equipo |
| 3 | Routing path-based `/{org-slug}/dashboard/...` | Mover pages a `app/[org]/` dynamic segment |
| 4 | Org switcher | Para usuarios que pertenecen a multiples organizaciones |
| 5 | Tests de aislamiento RLS | 2 orgs de prueba, verificar zero cross-org leakage |

### Fase 3: Billing y Tiering (3-4 semanas)

**Objetivo:** Integracion Stripe, planes de subscripcion, feature gating.

| # | Tarea | Detalles |
|---|-------|---------|
| 1 | Crear tablas `subscriptions`, `feature_flags`, `org_feature_overrides` | Migration SQL |
| 2 | Integrar Stripe | Checkout session, webhooks, customer portal |
| 3 | Dashboard de billing | Pagina para que el owner gestione su plan |
| 4 | Middleware de feature gating | `requireFeature()` en server actions |
| 5 | Metering de uso | Conteo de branches y staff para enforcement de limites |
| 6 | Trial y past-due handling | 14 dias trial, grace period 7 dias, read-only mode |

**Flujo Stripe:**
```
Org Creation --> Stripe Customer Created --> Trial (14 dias)
  --> Plan Selection --> Stripe Checkout --> Webhook: checkout.session.completed
  --> Active Subscription --> Webhook: invoice.paid / invoice.payment_failed
  --> Cancellation --> Webhook: customer.subscription.deleted --> status = 'churned'
```

### Fase 4: Abstraccion Vertical (4-6 semanas)

**Objetivo:** Extraer Barber.OS como plugin, establecer arquitectura de verticales.

| # | Tarea | Detalles |
|---|-------|---------|
| 1 | Crear estructura `src/verticals/barber/` | Mover queue, breaks, discipline, checkin, barber-panel |
| 2 | Implementar interface `VerticalPlugin` | Registro de permisos, rutas, settings, entity labels |
| 3 | Registry de verticales | `src/verticals/registry.ts` |
| 4 | Permisos dinamicos por vertical | Core permissions + vertical-specific permissions |
| 5 | Renombrar `barber_id` -> `provider_id` | Migration de columnas en queue_entries, visits, etc. |
| 6 | Crear `commission_rules` como opt-in | Coexistencia con sistema legacy de 3 niveles |
| 7 | Crear `custom_field_definitions` + `custom_field_values` | Campos personalizados por tenant y entidad |

### Fase 5: White-labeling y Marketplace (3-4 semanas)

**Objetivo:** Branding personalizado por tenant, dominios custom.

| # | Tarea | Detalles |
|---|-------|---------|
| 1 | Crear tabla `white_label_config` | Migration SQL |
| 2 | Theme provider dinamico | Lee colores/logo desde config del tenant |
| 3 | Layout dinamico | Titulo, favicon, metadata por org |
| 4 | Dominios custom | Vercel domain aliases + DNS verification |
| 5 | Panel super-admin SmartHub | Gestion de todos los tenants |
| 6 | Marketplace de verticales | Pagina para explorar/activar verticales |

---

## 8. Verificacion y Testing

### 8.1 Aislamiento Multi-tenant

- [ ] Crear 2 organizaciones de prueba (Org A y Org B)
- [ ] Verificar que queries de Org A **nunca** retornan datos de Org B
- [ ] Verificar que RLS bloquea acceso cross-org incluso con `createAdminClient()`
- [ ] Verificar que `clients.phone` puede existir en ambas organizaciones
- [ ] Verificar que un usuario en Org A no puede ver branches/staff/visits de Org B

### 8.2 Regresion Funcional (Monaco debe seguir funcionando identicamente)

- [ ] Check-in de cliente, asignacion a cola, completar servicio
- [ ] Calculo de comisiones (3 tiers: staff-service > service default > staff global)
- [ ] Clock in/out con deteccion automatica de tardanza
- [ ] Calculo de salario (fixed / commission / hybrid)
- [ ] Sistema de puntos de fidelidad (earned + redeemed)
- [ ] Gestion de descansos (request > approve > ghost entry > complete)
- [ ] Sistema disciplinario (evento > conteo mensual > consecuencia)
- [ ] Venta directa de productos con comision

### 8.3 Stripe Integration

- [ ] `stripe trigger checkout.session.completed`
- [ ] `stripe trigger invoice.payment_failed`
- [ ] `stripe trigger customer.subscription.updated`
- [ ] `stripe trigger customer.subscription.deleted`

### 8.4 Feature Gating

- [ ] Org en plan Basic **no** puede acceder a face recognition
- [ ] Org en plan Basic **no** puede crear mas de 1 sucursal
- [ ] Org en plan Basic **no** puede tener mas de 3 staff activos
- [ ] Org en plan Pro tiene acceso a commission_rules, discipline, etc.
- [ ] Override por org funciona (feature habilitada aunque el plan no lo incluya)

### 8.5 White-labeling

- [ ] Colores del tema cambian segun `white_label_config` de cada org
- [ ] Logo y favicon se muestran correctamente por org
- [ ] `app_name` se refleja en el titulo del navegador y layout

---

## Archivos Criticos a Modificar

| Archivo | Cambio Principal |
|---------|-----------------|
| `src/lib/types/database.ts` | Agregar `org_id` a las 33 interfaces (570 lineas) |
| `src/lib/actions/queue.ts` | Refactorizar logica de comisiones + cola al vertical |
| `src/lib/actions/auth.ts` | Extender con org_id, firmar cookies, multi-org |
| `src/lib/permissions.ts` | Dividir en core vs vertical-specific |
| `supabase/migrations/001_initial_schema.sql` | Referencia para reescribir RLS |
| `src/lib/barber-utils.ts` | Mover al vertical barber |
| `src/stores/branch-store.ts` | Agregar org_id al Zustand store |
| `src/lib/actions/*.ts` (24 archivos) | Agregar filtro org_id via OrgScopedClient |

---

> **Tiempo estimado total:** 17-24 semanas (5 fases)
> **Principios:** SOLID, modularidad, inyeccion de logica vertical, coexistencia con sistema actual durante transicion.
