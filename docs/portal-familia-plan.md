# Portal de Familia — Plan de ejecución

Documento de planificación derivado de `pdfam.md`. Alcance: portal accesible desde navegador (responsivo), orientado a perfiles **cliente** del CRM, con los 8 módulos y timeline en una misma experiencia clara para adultos mayores.

## Contexto técnico actual

| Capa | Estado hoy | Implicación |
|------|------------|-------------|
| Frontend | Next.js 15, App Router, `next-intl`, Tailwind 4 | Nuevas rutas bajo `/portal` (o locale-aware) con layout dedicado |
| Backend | FastAPI, SQLAlchemy, Alembic | Nuevos modelos, routers y migraciones |
| Datos | Solo tabla `leads` | Dominio CRM/caso/contrato/documentos es **greenfield** en este repo |
| Auth | No existe | Bloqueante transversal — Fase 0 |
| Archivos | No hay uploads | Storage (S3/R2 o volumen) + API multipart |

**Decisión arquitectónica pendiente (confirmar con negocio):**

1. **CRM en este monorepo** — Postgres como sistema de registro; staff usa futura UI admin o integración.
2. **CRM externo** — Este portal consume API del CRM (webhooks/sync); Eternova solo sirve UI + proxy de archivos.
3. **Híbrido** — Casos y estados en CRM externo; archivos y portal en Eternova.

El plan siguiente asume **opción 1** (máximo control en repo) con puntos de extensión para CRM externo.

---

## Rama de trabajo

```
cursor/portal-familia-d382
```

Convención de ramas hijas sugeridas al implementar por fases:

- `cursor/portal-familia-auth-d382`
- `cursor/portal-familia-api-d382`
- `cursor/portal-familia-ui-d382`

O commits incrementales en `cursor/portal-familia-d382` si se prefiere un solo PR con merges internos por milestone.

---

## Principios de UX (requisitos del negocio)

- Una pantalla principal con **timeline** bajo el banner y **módulos** accesibles sin laberinto de menús.
- Tipografía grande, botones con etiquetas explícitas (“Descargar contrato”, “Tomar foto”, “Ir a tienda virtual”).
- Feedback inmediato bajo cada carga de archivo (éxito / error).
- Fechas al usuario: **dd/mm/yyyy** en timeline; en módulo cremación: **dd de mm de YYYY** (texto legible).
- Responsivo móvil primero (fotos desde cámara).
- Accesibilidad: contraste, foco visible, `prefers-reduced-motion` (alineado con skills del repo).

---

## Timeline de proceso (8 etapas)

Orden y etiquetas de cara al usuario:

| # | Etapa | Disparador de “completada” (ejemplo) |
|---|--------|--------------------------------------|
| 1 | Firma de contrato | Contrato firmado disponible y descargado/registrado |
| 2 | Carga de documentos | 3 documentos requeridos subidos |
| 3 | Autorización de documentos | Staff marca documentos aprobados |
| 4 | Registro Civil | Permiso/registro disponible para descarga |
| 5 | Fecha cremación | Fecha agendada publicada al cliente |
| 6 | Elección urna y ánfora | Cliente visitó tienda o marcó elección (definir métrica) |
| 7 | Entrega de ánfora | Entrega coordinada y bloqueada para edición |
| 8 | Obituario | Modelo TBD — placeholder en v1 |

El backend expone `current_stage` y fechas por etapa; el front renderiza stepper horizontal (desktop) / vertical compacto (móvil).

---

## Módulos funcionales

### M1 — Firma de contrato

- **Cliente:** descargar PDF del contrato firmado.
- **Staff CRM:** subir/reemplazar PDF; flag `available`.
- **Si no disponible:** mensaje claro (“Su contrato aún no está disponible”).
- Mismas reglas de disponibilidad para descarga en M4 y certificado cremación (M5).

### M2 — Carga de documentos

Tres slots obligatorios:

1. Certificado de defunción  
2. Carnet solicitante  
3. Carnet fallecido  

Por slot: **Tomar foto** (input `capture`) o **Elegir archivo** (jpg, pdf). Estado bajo cada slot. Validación MIME/tamaño en API.

### M3 — Personas autorizadas

Campos: nombre, parentesco, teléfono celular. Mínimo 1, máximo 8. CRUD solo cliente (hasta política de negocio).

### M4 — Registro de defunción y permiso sepultar/cremar

Descarga de PDF subido por usuario autorizado (mismo patrón que contrato).

### M5 — Fecha de cremación

Mensaje: “Su servicio será realizado el: [calendario] {fecha}”. Descarga certificado de cremación cuando staff lo suba.

### M6 — Elección urna y ánfora

Copy + botón **Ir a tienda virtual** → URL WordPress (configurable por entorno/caso).

### M7 — Entrega de ánfora

- Opción A: retiro en crematorio.  
- Opción B: dirección de entrega (editable hasta `delivery_locked_at`).  
- Fecha y hora de coordinación obligatorias en ambos casos.

### M8 — Obituario

Reservado: UI placeholder, sin lógica de negocio hasta definición de modelo.

---

## Modelo de datos (borrador)

```
users
  id, email, password_hash | external_id, role (client|staff|admin), created_at

family_cases
  id, client_user_id, plan_slug, deceased_name?, status, created_at, updated_at

case_timeline
  case_id, stage_key, completed_at?, display_date?, notes_internal

documents
  id, case_id, kind (contract_signed|death_cert|applicant_id|deceased_id|
        burial_permit|cremation_cert), storage_key, mime, uploaded_by_user_id,
        available_to_client, created_at

authorized_persons
  id, case_id, name, relationship, phone, sort_order

cremation_schedule
  case_id, scheduled_at, message_published_at

urn_selection
  case_id, shop_visited_at?, external_order_ref?

anfora_delivery
  case_id, mode (pickup|delivery), address?, scheduled_at, delivery_locked_at

audit_log (recomendado)
  case_id, actor_user_id, action, metadata, created_at
```

Índices por `client_user_id` y `case_id`; todas las consultas del portal filtran por usuario autenticado.

---

## API (FastAPI) — endpoints orientativos

| Área | Métodos | Notas |
|------|---------|--------|
| Auth | POST login, refresh, logout; magic link opcional | Cookies httpOnly o JWT en cookie |
| Caso | GET `/api/portal/case` | Timeline + resumen módulos |
| Contrato / permisos / cert | GET download | 404 + mensaje negocio si no available |
| Documentos cliente | POST multipart por `kind` | Staff: PUT availability |
| Personas | GET/POST/PATCH/DELETE | Máx 8 |
| Cremación | GET schedule + cert download | |
| Entrega | GET/PATCH delivery | PATCH rechazado si locked |
| Staff (futuro) | POST uploads, PATCH timeline | Rol `staff` |

Rate limit y antivirus: extender patrón de `backend/app/rate_limit.py`.

---

## Frontend (Next.js) — estructura

```
frontend/src/app/[locale]/portal/
  layout.tsx          # Sin header marketing; banner portal familia
  page.tsx            # Timeline + acordeón/secciones de 8 módulos
  components/
    FamilyTimeline.tsx
    ModuleContract.tsx
    ModuleDocuments.tsx
    ModuleAuthorizedPersons.tsx
    ...
frontend/messages/*.json   # Cadenas portal (es prioritario)
```

- Server Components para datos del caso; Client Components para cámara/upload y formularios.
- Server Actions o fetch a FastAPI con sesión (patrón similar a `contact.ts`).
- Protección: middleware que exige sesión en `/portal/*`.

---

## Fases de implementación

### Fase 0 — Fundamentos (bloqueante)

- [ ] Decisión CRM interno vs externo
- [ ] Auth: usuarios `client` vinculados a `family_cases`
- [ ] Migraciones Alembic iniciales
- [ ] Storage de archivos (dev: disco local; prod: objeto)
- [ ] Variables de entorno documentadas

**Entregable:** login de prueba + caso seed + health del storage.

### Fase 1 — Timeline y shell del portal

- [ ] Layout portal + banner
- [ ] Stepper 8 etapas con fechas dd/mm/yyyy
- [ ] API `GET case` con etapas mock/seed

**Entregable:** pantalla única navegable sin lógica de archivos.

### Fase 2 — Descargas staff-driven (M1, M4, M5 cert)

- [ ] Modelo `documents` + upload staff
- [ ] Descarga segura cliente + estados “no disponible”

### Fase 3 — Carga documentos cliente (M2)

- [ ] UI foto/archivo × 3
- [ ] Multipart API + validación + mensajes bajo cada slot

### Fase 4 — Personas autorizadas (M3)

- [ ] Formulario lista 1–8 con validación teléfono

### Fase 5 — Cremación y tienda (M5 fecha, M6)

- [ ] Fecha formato largo en español
- [ ] Link configurable a WordPress

### Fase 6 — Entrega ánfora (M7)

- [ ] Retiro vs domicilio + fecha/hora
- [ ] Bloqueo de edición post-coordinación (`delivery_locked_at`)

### Fase 7 — Staff mínimo y autorización etapa 3

- [ ] Panel o endpoints staff: aprobar documentos, avanzar timeline
- [ ] Notificaciones email (extender `mail.py`)

### Fase 8 — Obituario (M8) y endurecimiento

- [ ] Placeholder / spec cuando negocio defina modelo
- [ ] Auditoría, pruebas E2E portal, revisión accesibilidad
- [ ] Actualizar copy público en `messages/es.json` (proceso ya no dice “sin carga”)

---

## Dependencias y riesgos

| Riesgo | Mitigación |
|--------|------------|
| CRM ya existe fuera del repo | Capa anti-corruption + sync; no duplicar maestro de clientes |
| Datos sensibles (carnets, defunción) | Cifrado en reposo, URLs firmadas cortas, logs sin PII |
| Adultos mayores / baja alfabetización digital | UX testing; botones grandes; soporte WhatsApp en paralelo |
| Obituario indefinido | Módulo deshabilitado visualmente o “Próximamente” |
| Rate limit en memoria | Redis o límite en reverse proxy en prod multi-réplica |

---

## Criterios de aceptación globales

1. Solo usuarios con rol **cliente** acceden al portal; otros roles redirigen o 403.
2. Timeline visible bajo el banner con etapa actual resaltada.
3. Los 7 módulos definidos operativos; obituario según spec v2.
4. Misma pantalla (scroll/secciones) en desktop y móvil usable.
5. PDF solo cuando `available_to_client`; mensaje amigable si no.
6. Tres documentos con feedback de carga individual.
7. 1–8 personas autorizadas enforceado en API.
8. Entrega editable solo antes de bloqueo staff.

---

## Próximo paso recomendado

Iniciar **Fase 0** en `cursor/portal-familia-d382`: migración `users` + `family_cases` + auth por magic link (email ya usado en leads) y ruta `/portal` protegida con timeline estático conectado a seed.

---

## Referencias en repo

- Patrón API: `backend/app/routers/contact.py`, `frontend/src/actions/contact.ts`
- i18n: `frontend/messages/es.json`, `frontend/src/middleware.ts`
- Deploy: `docker-compose.yml`, `deploy/railway-variables.md`