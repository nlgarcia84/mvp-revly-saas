# Instrucciones para agentes de OpenCode

## Proyecto
Revly — SaaS para gestión de negocios locales (reseñas Google, fidelización, puntos, descuentos).

## Stack
- Next.js 16 App Router + TypeScript + Prisma + Supabase
- Google Places API + Google Business Profile API + OAuth 2.0
- Resend (email), Stripe (pagos), qrcode (QR server-side)
- Despliegue: Vercel, push automático a `main` → producción

## Despliegue en Vercel (leer antes de tocar despliegue)
- `vercel-build` valida el aislamiento de Preview, genera Prisma y compila Next. **No** aplica migraciones.
- **Nada que dependa de una variable de entorno puede ejecutarse al importar un módulo**, o el build revienta en "Collecting page data". Ver `getStripe()` en `src/lib/stripe.ts` como patrón correcto (cliente perezoso).
- Preview debe usar servicios de prueba separados: **no copiar secretos de Production a Preview**. Configurar `PREVIEW_SUPABASE_PROJECT_REF`, Auth/BD del proyecto de pruebas, Stripe test y notificaciones controladas. `scripts/ci/check-preview-env.mjs` bloquea configuraciones incoherentes. Ver `docs/CI_CD.md`.
- `npx prisma migrate dev` **ya funciona** (oct 2026): se corrigieron las 3 migraciones con SQL inválido. Aun así, `prisma migrate deploy` + `prisma migrate diff` es la vía segura para producción.
- **La cadena de migraciones ya se reproduce desde cero**: `prisma migrate deploy` sobre una base vacía deja el esquema idéntico a `schema.prisma` (verificado). Las migraciones están escritas de forma idempotente (`ADD COLUMN IF NOT EXISTS`, `DROP ... IF EXISTS`) porque la base original se generó con `prisma db push` y no con migraciones.
- Si se edita una migración ya aplicada, Prisma 7 **no** valida checksums en `migrate deploy` (sí en `migrate dev`). Para sincronizar `_prisma_migrations.checksum` hay que hacer `UPDATE _prisma_migrations SET checksum = '<sha256 del migration.sql>' WHERE migration_name = '...'` (`migrate resolve --applied` falla con P3008 si ya está aplicada).
- **El pooler de Supabase en modo sesión está limitado a 15 conexiones** (`EMAXCONNSESSION`). `src/lib/db.ts` ya lo mitiga: `pg.Pool` con `max: 1` + `idleTimeoutMillis: 1000` y, si la URL apunta a `pooler.supabase.com:5432`, la reescribe al **transaction pooler** (`:6543` + `pgbouncer=true`). No quitar ese rewrite: con varias lambdas concurrentes el pool de sesión se agota.
- El proyecto tiene **Deployment Protection**: los previews redirigen a `vercel.com/sso-api` y solo los ve la sesión del owner.
- Comprobar deployments: `vercel ls`, `vercel inspect <url> --wait`, `vercel inspect <id> --logs`.

## Rama principal
- `main` es la rama de producción. `.github/workflows/production.yml` valida, compila, migra, despliega sin asignar dominio, verifica y promueve. `vercel.json` desactiva el despliegue Git de `main` para evitar carreras con las migraciones.
- Los features van en rama propia (`store-locator`, etc.) y se mergean a `main` con un PR: https://github.com/nlgarcia84/mvp-revly-saas/pulls

## Flujo de trabajo
Para elegir perfil de Codex, consultar documentación oficial vigente y ejecutar comprobaciones locales, ver [Harness de ingeniería](docs/HARNESS.md).

1. Crear una rama de feature y hacer los cambios.
2. Ejecutar `npx prisma generate`, `npm run typecheck`, `npm run test:ci` y `npm run test:pipeline`.
3. Abrir un PR a `main`, esperar CI y revisar la Preview con servicios de prueba.
4. Mergear con los checks obligatorios; Production coordina migraciones y publicación.
5. Revisar el resultado del workflow y los smoke checks. Activación y recuperación: `docs/CI_CD.md`.

## Estructura clave
- `src/app/(dashboard)/business/[id]/page.tsx` — Dashboard principal del negocio
- `src/app/page.tsx` — Landing page
- `src/app/globals.css` — Estilos globales
- `src/actions/google-reviews.ts` — Actions de reseñas (server actions)
- `src/lib/google-business-profile.ts` — Cliente GBP API (`getBusinessReviews`, `getBusinessProfileData`, `replyToBusinessReview`)
- `src/lib/google-places.ts` — Cliente Places API (`fetchPlaceDetails`, `resolveShortUrl`, `extractPlaceId`, `resolveWithTextSearch`)
- `src/components/google-reviews-section.tsx` — Componente de reseñas con ResponseModal
- `src/actions/points.ts` — Sistema de puntos
- `src/actions/business.ts` — CRUD de negocios
- `src/actions/send.ts` — Envío de invitaciones
- `src/actions/redeem.ts` — Canje de descuento
- `src/lib/notifications.ts` — Notificaciones email
- `src/components/ui/landing-card.tsx` — Tarjetas de landing
- `src/lib/store-hours.ts` — Horarios del local (tipos, validación, `isCurrentlyOpen`)
- `src/actions/store-locator.ts` — Actions de dirección, geocodificación y fotos
- `src/components/store-locator-section.tsx` — Panel "Mi local" del dashboard
- `src/components/public-store-info.tsx` — Bloque "Dónde encontrarnos" en `/{slug}`

## Store Locator (rama `store-locator`, 2026-10-01)
- `Business`: `address`, `latitude`, `longitude`, `openingHours` (Json), `photos` (Json). Migración `20261001000000_add_store_locator`.
- **Convención de días: `0 = lunes` … `6 = domingo`.** NO es `Date.getDay()` de JS (que empieza en domingo). Traducir siempre con `jsDayToWeekDay(jsDay)` = `(jsDay + 6) % 7`.
- Horarios: máx. 2 franjas/día, modos `hours` / `variable` / `always`. Un día abierto sin franjas válidas se trata como cerrado al parsear.
- Fotos: bucket `business-photos` (público), máx. 8, 5 MB, PNG/JPEG/WebP. Creado con `scripts/setup-storage.ts`.
- Tests: `src/lib/__tests__/store-hours.test.ts`.
- Doc completa: `docs/STORE_LOCATOR.md`.

## Reseñas de Google
- **GBP API** (`getBusinessReviews`): URL con `readMask=reviewer,starRating,comment,createTime,name&sortOrder=NEWEST`, paginación con `nextPageToken`. Devuelve `reviewName` para poder responder.
- **Places API** (`fetchPlaceDetails`): URL con `reviews_sort=most_recent`. Máximo 5 reseñas. `reviewName` no disponible → botón "Ir a Google a responder".
- **Fallback**: si GBP no conectado o la API falla, se usa Places API automáticamente.

## Sistema de puntos
- `claimTicketPoint`: 1 punto/día, valida `customer.points < 10` (cap máximo 10)
- `addPointToCustomer`: `select` explícito de campos, notificación con error throwing
- `setCustomerPoints`: valida rango 0-10

## Notificaciones
- `notifyCustomerDiscount` y `notifyCustomerRegistered` lanzan error si `sendEmail` falla (sin fallo silencioso).

## Tema
- Light: paleta `stone` (no `neutral`) — `bg-stone-50`, `text-stone-600`, `border-stone-200`
- Dark: sin cambios respecto a `neutral`
- Componentes: `LandingCard` usa `stone` palette

## Cambios recientes
- Store Locator completo: dirección, mapa por iframe, hasta 8 fotos y horarios por día (rama `store-locator`)
- Cliente de Stripe perezoso (`getStripe()`): el build ya no depende de `STRIPE_SECRET_KEY`
- CI/CD preparado con validación de Preview; sustituir las antiguas variables copiadas de Production por credenciales de prueba antes de activarlo (ver `docs/CI_CD.md`)
- `reviewName` disponible en reseñas GBP y Places (para responder)
- `readMask=reviewer,starRating,comment,createTime,name` en GBP API reviews
- `sortOrder=NEWEST` en GBP API
- `reviews_sort=most_recent` en Places API
- Ordenamiento client-side por `time` descendente como safety net
- Light theme con `stone` palette
- Cap máximo de puntos: 0-10
- Notificaciones con error throwing
