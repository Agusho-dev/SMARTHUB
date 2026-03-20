# SmartHub - Migration Log

> Documento vivo que registra cada cambio realizado durante la transformacion SaaS multi-tenant.
> Usar como contexto para futuras sesiones de desarrollo.

---

## Fase 1: Foundation Multi-tenant (COMPLETADA - 2026-03-16)

### Objetivo
Agregar `org_id` a la base de datos, crear tabla `organizations`, migrar Monaco como primer tenant.

### Migraciones aplicadas en Supabase (proyecto: bkkbvlkqijuwdxozccmo)

| # | Nombre | Descripcion |
|---|--------|-------------|
| 001 | `baseline_enums_extensions` | Enums (user_role, queue_status, payment_method, etc.), extension pgvector, funcion `update_updated_at()` |
| 002 | `baseline_core_tables` | roles, branches, role_branch_scope, staff, clients, services, staff_service_commissions, service_tags, products |
| 003 | `baseline_operational_tables` | payment_accounts, break_configs, break_requests, queue_entries, visits, visit_photos, product_sales, transfer_logs, expense_tickets, fixed_expenses |
| 004 | `baseline_hr_loyalty_settings` | staff_schedules, staff_schedule_exceptions, attendance_logs, salary_configs, salary_payments, incentive_rules, incentive_achievements, disciplinary_rules, disciplinary_events, rewards_config, client_points, point_transactions, client_loyalty_state, client_face_descriptors, staff_face_descriptors, review_requests, client_reviews, app_settings |
| 005 | `baseline_functions` | is_admin_or_owner(), next_queue_position(), on_queue_completed() trigger, update_client_loyalty_state() trigger, break functions, calculate_barber_salary(), get_occurrence_count(), get_available_barbers_today(), match_staff_face_descriptor() |
| 006 | `baseline_rls_policies` | RLS policies para las 37 tablas originales |
| 007 | `baseline_views_realtime_storage` | Vista branch_occupancy, realtime para staff/attendance_logs/queue_entries/break_requests, storage buckets visit-photos y staff-avatars |
| 030 | `organizations` | Tabla `organizations`, `org_id` (nullable) en las 37 tablas, indexes idx_{tabla}_org, funcion `current_user_org_id()`, drop unique constraints para hacerlas compuestas con org_id |
| 031 | `org_settings_members` | Tablas `org_settings` y `org_members`, funcion `get_org_settings()`, constraints compuestos: (org_id, phone) en clients, (org_id, name) en service_tags y roles |
| 032 | `rls_org_isolation` | Funciones helper `user_belongs_to_org()` e `is_org_admin_or_owner()`. DROP + CREATE de TODAS las RLS policies con guard `org_id = current_user_org_id()` |
| 033 | `update_functions_org_id` | Actualizacion de next_queue_position(), calculate_barber_salary(), get_occurrence_count(), get_available_barbers_today(), branch_occupancy view con org_id |

### Estado de la DB
- 40 tablas totales (37 originales + organizations, org_settings, org_members)
- Todas con RLS habilitado
- `org_id` es NULLABLE en tablas existentes (se hara NOT NULL despues del backfill con Monaco como primer tenant)
- Vista `branch_occupancy` incluye `org_id`

### Archivos TypeScript creados/modificados

| Archivo | Cambio |
|---------|--------|
| `src/lib/org-context.ts` | NUEVO - `resolveOrgFromSlug(slug)`, `getOrgIdFromUser()`, `getOrgFromUser()` usando React cache() |
| `src/lib/org-scoped-client.ts` | NUEVO - Clase `OrgScopedClient` con metodos `.from(table).select/insert/update/delete()` que auto-inyectan org_id |
| `src/lib/types/database.ts` | MODIFICADO - `org_id: string` en todas las interfaces, nuevos tipos: Organization, OrgSettings, OrgMember, OrgStatus, OrgPlan, OrgRole, OrgMemberStatus. StaffStatus corregido a incluir 'paused' | 'blocked'. Eliminadas interfaces duplicadas (PaymentAccount, ExpenseTicket, TransferLog) |
| `src/stores/branch-store.ts` | MODIFICADO - Agregados `orgId`, `orgSlug`, `setOrg()` al Zustand store |
| `src/app/dashboard/configuracion/configuracion-client.tsx` | FIX - Agregado `org_id: ''` al objeto default de RewardsConfig |

### Notas tecnicas
- `current_user_org_id()` es SQL STABLE SECURITY DEFINER - cacheada por transaccion PostgreSQL para performance en RLS
- `OrgScopedClient` es un wrapper thin, no reemplaza SupabaseClient. Acceso al client base via `.client`
- Las policies de review_requests y client_reviews permiten acceso anonimo (OR true) porque las reviews se acceden via token publico
- Los security advisors reportan `function_search_path_mutable` en varias funciones - pendiente de hardening

### Pendiente para Fase 2
- Los 24 server actions en `src/lib/actions/` aun usan `supabase.from()` directo sin org_id
- No existe pagina de signup/onboarding
- El routing es flat (no path-based con [org] slug)
- `org_id` es nullable - necesita backfill + ALTER NOT NULL despues de crear org default

---

## Fase 2: Aislamiento y Onboarding (EN PROGRESO)

### Objetivo
Actualizar server actions con OrgScopedClient, crear flujo de signup, routing org-scoped.

### Archivos creados

| Archivo | Descripcion |
|---------|-------------|
| `src/lib/actions/helpers.ts` | NUEVO - `getServerOrgId()` (lee de barber_session cookie o auth user), `requireOrgId()`, `createOrgScopedAdmin()`, `createOrgScopedAdminFor(orgId)` |

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/lib/actions/auth.ts` | `loginWithPin`: ahora incluye `org_id` en select de staff y en barber_session cookie. `getBarberSession`: retorna `org_id` del staff. `verifyBarberPin`: incluye org_id en select. |
| `src/lib/actions/barber.ts` | Reemplazado `createAdminClient()` con `createOrgScopedAdmin()` |
| `src/lib/actions/clients.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/settings.ts` | Agregado org_id en inserts |
| `src/lib/actions/calendar.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/attendance.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/salary.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/queue.ts` | Reemplazado con OrgScopedClient (complejo, incluye logica de comisiones) |
| `src/lib/actions/break-requests.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/breaks.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/disciplinary.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/incentives.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/products.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/finances.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/paymentAccounts.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/expense-tickets.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/sales.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/stats.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/rewards.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/roles.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/tags.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/visit-history.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/reviews.ts` | Reemplazado con OrgScopedClient |
| `src/lib/actions/barber-panel.ts` | Reemplazado con OrgScopedClient |

### Patron de migracion de server actions

Antes:
```typescript
const supabase = createAdminClient()
const { data } = await supabase.from('staff').select('*').eq('branch_id', branchId)
await supabase.from('visits').insert({ branch_id, client_id, ... })
```

Despues:
```typescript
const scoped = await createOrgScopedAdmin()
// Reads: chain .eq('org_id', scoped.org_id)
const { data } = await scoped.from('staff').select('*').eq('branch_id', branchId).eq('org_id', scoped.org_id)
// Inserts: include org_id in payload
await scoped.from('visits').insert({ branch_id, client_id, org_id: scoped.org_id, ... })
```

Para operaciones que no necesitan org scoping (auth, storage):
```typescript
const scoped = await createOrgScopedAdmin()
scoped.client.auth.admin.createUser(...)  // acceso al client base
scoped.client.storage.from('bucket')...   // storage no tiene org_id
```

### Nota tecnica: OrgScopedClient
Se intento usar una clase wrapper `OrgScopedClient` que auto-inyectara `org_id`, pero rompia la inferencia de tipos de Supabase (GenericStringError en todos los `.from().select()`). Solucion final: `Object.assign(db, { org_id, client: db })` — el admin client de Supabase se extiende con `org_id` y `client`, manteniendo inferencia de tipos completa. Los action files usan `scoped.from('table').eq('org_id', scoped.org_id)` para reads y `{ ..., org_id: scoped.org_id }` para inserts.

### Tareas

| # | Tarea | Estado | Archivos |
|---|-------|--------|----------|
| 1 | Actualizar 24 server actions para usar OrgScopedClient | COMPLETADA | `src/lib/actions/*.ts` |
| 2 | Pagina `/signup` con registro de organizacion | COMPLETADA | `src/app/(auth)/signup/page.tsx`, `src/lib/actions/signup.ts` |
| 3 | Onboarding wizard (branch, team) | COMPLETADA | `src/app/onboard/page.tsx`, `src/lib/actions/onboard.ts` |
| 4 | Middleware (auth guard, session refresh) | COMPLETADA | `src/middleware.ts` |
| 5 | `org_id` NOT NULL en todas las tablas | COMPLETADA | Migration 034 |
| 6 | Triggers propagando org_id | COMPLETADA | Migrations 035, 036 |
| 7 | Org switcher (multi-org users) | PENDIENTE | |
| 8 | Tests de aislamiento RLS | PENDIENTE | |

### Archivos creados en Fase 2 (segunda parte)

| Archivo | Descripcion |
|---------|-------------|
| `src/lib/actions/signup.ts` | Server action: crea auth user + organization + org_settings + org_member + staff (owner). Cookie `onboarding_org` para wizard. |
| `src/lib/actions/onboard.ts` | Server actions: `createBranch()`, `inviteStaff()`, `completeOnboarding()`. Lee cookie onboarding. |
| `src/app/(auth)/signup/page.tsx` | Formulario de registro: nombre negocio, slug (auto-generado, check disponibilidad), vertical, datos admin. Usa `(auth)` layout. |
| `src/app/onboard/page.tsx` | Wizard 3 pasos: 1) Crear sucursal, 2) Agregar equipo (skip-able), 3) Completado → redirect a login. |
| `src/middleware.ts` | Session refresh, proteccion `/dashboard` (requiere auth), proteccion `/onboard` (requiere cookie), redirect login/signup si ya autenticado. |

### Migraciones aplicadas

| # | Nombre | Descripcion |
|---|--------|-------------|
| 034 | `org_id_not_null` | ALTER COLUMN org_id SET NOT NULL en las 37 tablas (DB vacia, no requirio backfill) |
| 035 | `fix_trigger_org_id` | `on_queue_completed()` ahora propaga `NEW.org_id` a visits, client_points, point_transactions |
| 036 | `fix_loyalty_trigger_org_id` | `update_client_loyalty_state()` ahora propaga `NEW.org_id` a client_loyalty_state |

### Estado final Fase 2

- Build exitoso con `next build` (0 errores TypeScript, 0 errores de compilacion)
- Flujo completo: `/signup` → `/onboard` (branch + team) → `/login` → `/dashboard`
- Todas las tablas tienen `org_id NOT NULL`
- Todos los triggers propagan `org_id`
- Middleware protege rutas y refresca sesion de Supabase
- Contexto de org se resuelve desde: barber_session cookie (PIN) o staff.org_id (auth user)

---

## Fase 3: Seguridad, Multi-org y Billing (COMPLETADA - 2026-03-16)

### Objetivo
Tests de aislamiento RLS, hardening de funciones SQL, org switcher para multi-org, billing foundations, rebranding a SmartHub.

### Tests de aislamiento RLS

Se crearon 2 organizaciones de test (Alpha/Beta) con datos independientes y se verifico:
- **Reads**: Alpha solo ve datos Alpha, Beta solo ve datos Beta (branches, clients, services, staff)
- **Cross-org writes**: Beta no puede INSERT en org de Alpha (RLS bloquea con `new row violates row-level security`)
- **Cross-org updates**: Beta no puede UPDATE datos de Alpha (0 rows affected)
- **Anonymous**: Anon ve 0 rows en todas las tablas excepto organizations (public by design)
- **Resultado**: 9/9 tests PASS, zero cross-org leakage

### Migraciones aplicadas

| # | Nombre | Descripcion |
|---|--------|-------------|
| 037 | `security_hardening` | `SET search_path = public` en 16 funciones, view `branch_occupancy` ahora SECURITY INVOKER, policy `client_reviews_insert_any` tightened |
| 038 | `fix_view_security_invoker` | `ALTER VIEW branch_occupancy SET (security_invoker = true)` |

### Security advisors: 0 warnings, 0 errors (all clear)

### Archivos creados

| Archivo | Descripcion |
|---------|-------------|
| `src/lib/billing.ts` | Plan limits (basic/pro/enterprise), trial helpers (`getTrialDaysRemaining`, `isTrialExpired`, `canUseFeature`) |
| `src/lib/actions/org-switcher.ts` | Server action `switchOrg()`: valida membership, setea cookie `active_org_id`, revalidate |

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/lib/actions/helpers.ts` | `getServerOrgId()` ahora chequea cookie `active_org_id` (org switcher) antes de fallback a staff table |
| `src/app/dashboard/layout.tsx` | Fetch orgs del usuario + trial info, pasa `orgs`, `currentOrgId`, `trialDaysRemaining` al shell |
| `src/components/dashboard/dashboard-shell.tsx` | Org switcher (dropdown en sidebar cuando hay 2+ orgs), trial banner (azul/amarillo/rojo segun dias), org name dinamico reemplaza "Monaco" |
| `src/app/page.tsx` | Rebranding a SmartHub: hero section, badge SaaS, CTA "Crear organizacion gratis", footer |
| `src/app/(auth)/login/page.tsx` | Rebranding a SmartHub (icono Zap, titulo SmartHub) |
| `src/app/layout.tsx` | Metadata actualizada: title "SmartHub", description SaaS |

### Org switcher - flujo tecnico

1. Dashboard layout fetch `staff` records del user → deduce org_ids → fetch organizations
2. `DashboardShell` recibe `orgs[]` y `currentOrgId` — si hay 2+ orgs muestra Select en sidebar
3. Al cambiar org → `switchOrg()` server action → valida membership → setea cookie `active_org_id`
4. `getServerOrgId()` prioriza: barber_session cookie → active_org_id cookie → staff fallback
5. Page reload para refrescar todo el contexto

### Estado final Fase 3

- 0 security advisories (Supabase linter clean)
- 0 TypeScript errors, build exitoso
- RLS aislamiento verificado con tests automatizados
- Org switcher funcional (multi-org ready)
- Trial banner con 3 estados (info/warning/expired)
- Plan limits definidos para basic/pro/enterprise
- Landing page SmartHub con hero + CTA

---

## Fase 4: Plan Enforcement y Billing (COMPLETADA - 2026-03-16)

### Objetivo
Enforcer limites de plan en server actions, migrar inserts client-side a server actions, pagina de gestion de plan.

### Server actions creadas con plan enforcement

| Archivo | Funciones | Limite que enforcea |
|---------|-----------|---------------------|
| `src/lib/actions/branches.ts` | `createBranchAction()`, `updateBranchAction()`, `toggleBranchActive()` | maxBranches por plan |
| `src/lib/actions/staff.ts` | `createStaffAction()`, `updateStaffAction()` | maxStaffPerBranch por plan |
| `src/lib/actions/services.ts` | `createServiceAction()`, `updateServiceAction()` | maxServices por plan |
| `src/lib/actions/plan.ts` | `fetchPlanUsage()` | N/A (lectura) |

### Patron de enforcement

```typescript
// 1. Fetch org plan
const { data: org } = await scoped.from('organizations').select('plan').eq('id', scoped.org_id).single()
const limits = getPlanLimits(org.plan)

// 2. Count existing resources
const { count } = await scoped.from('table').select('id', { count: 'exact', head: true }).eq('org_id', scoped.org_id)

// 3. Block if at limit
if (count >= limits.maxXxx) return { error: 'Limite alcanzado...' }
```

### Migracion de inserts client-side a server actions

| Archivo | Antes | Despues |
|---------|-------|---------|
| `sucursales-client.tsx` | `supabase.from('branches').insert(data)` directo | `createBranchAction(data)` con limit check |
| `barberos-client.tsx` | `supabase.from('staff').insert(data)` directo | `createStaffAction(data)` con limit check |
| `servicios-client.tsx` | `supabase.from('services').insert(data)` + manual commission overrides | `createServiceAction(data)` atomico con overrides + limit check |

### Pagina /dashboard/plan

| Archivo | Descripcion |
|---------|-------------|
| `src/app/dashboard/plan/page.tsx` | Server component: fetch usage via `fetchPlanUsage()`, render plan comparison |
| `src/app/dashboard/plan/plan-client.tsx` | Client component: usage bars (branches, services, staff por sucursal), comparacion de 3 planes con features, CTAs upgrade |

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/lib/billing.ts` | Agregados `PLAN_DISPLAY_NAMES`, interfaz `PlanUsage` |
| `src/components/dashboard/dashboard-shell.tsx` | Agregado nav item "Plan" con icono Wallet |
| `src/app/dashboard/sucursales/sucursales-client.tsx` | Migrado de `createClient()` directo a server actions |
| `src/app/dashboard/barberos/barberos-client.tsx` | Migrado insert/update de staff a server actions |
| `src/app/dashboard/servicios/servicios-client.tsx` | Migrado insert/update de services + commission overrides a server actions |

### Limites por plan

| Recurso | Basic | Pro | Enterprise |
|---------|-------|-----|------------|
| Sucursales | 1 | 3 | Ilimitadas |
| Staff por sucursal | 5 | 15 | Ilimitados |
| Servicios | 20 | 50 | Ilimitados |
| Features | 4 core | +6 avanzadas | +3 premium |

### Estado final Fase 4

- 0 TypeScript errors, build exitoso
- Todos los creates de recursos (branches, staff, services) pasan por server actions con enforcement
- Pagina `/dashboard/plan` con usage bars y comparacion de planes
- Nav item "Plan" en sidebar del dashboard
- `sucursales-client`, `barberos-client`, `servicios-client` migrados de client-side mutations a server actions

### Pendiente para Fase 5
- Integrar billing con payment processor (MercadoPago/Stripe)
- Checkout flow para upgrade de plan
- Webhook de pagos + actualizacion automatica de plan
- Feature gating granular (bloquear acceso a paginas segun plan)
- Analytics avanzadas (CLV, frecuencia, utilizacion de sillas)
- PWA publica con ocupacion en tiempo real
- Notificaciones WhatsApp
