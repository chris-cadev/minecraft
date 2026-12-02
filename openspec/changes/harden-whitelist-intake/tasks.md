# Tasks

## 1. Firma + honeypot + llaves en DB

- [x] 1.1 Agregar `form_keys(llave PRIMARY KEY, creada_en)` + limpieza TTL + helper IP real (`CF-Connecting-IP` → `XFF` → `clientAddress`) en `lib/db.ts`; verificar con `node --test test/db.test.mjs` extendido que inserta, detecta duplicada y purga viejas.
- [x] 1.2 Implementar `lib/form-protection.ts` (`firmar/verificar HMAC-SHA256` 2h con `timingSafeEqual`, `nuevaLlave`, honeypot `__trampa`); verificar con test puro que firma válida pasa, manipulada/expirada falla y llave se genera única.

## 2. Whitelist PRG con estilos e idempotencia

- [x] 2.1 Emitir `__firma` + `__llave` + honeypot en `WhitelistFormCard.astro` (ambos prefijos) desde el GET `/`; verificar viendo fuente que los tres hidden viajan y que sin JS el form sigue POSTeando.
- [x] 2.2 Reescribir `POST /api/whitelist` a PRG: trampa → 303 falso, firma/llave inválida → 303 `/?error=...#whitelist`, válido → transacción llave+`createRequest` → 303 `/#confirmacion`, duplicado → 303 sin INSERT; verificar con `curl` que inválido ya trae `<link rel="stylesheet">` y que doble POST misma llave crea 1 fila.
- [x] 2.3 Render de errores en `GET /` (lee `?error`, pinta `WhitelistForm` con valores + `role=alert` + foco al primer error, Safari/Chrome/Firefox); verificar manual + `test:ui` onboarding que el error sale con CSS y preserva nick/contacto/motivo.

## 3. Origen + rate limit suave + admin CSRF

- [x] 3.1 Activar `checkOrigin` cuando `PUBLIC_HOST` es dominio fijo + `Origin/Referer` check en `middleware.ts` solo para `/api/*`; verificar que POST cross-site se bloquea y mismo-origen pasa en prod y dev.
- [x] 3.2 Rate limit en memoria por IP real en `/api/whitelist` (ventana corta, respuesta 429 en español con `Retry-After`); verificar con ráfaga `curl` que frena sin bloquear un POST aislado legítimo.
- [x] 3.3 Token `__csrf` firmado en forms y endpoints `/api/admin/*` (decide/retry/reopen/donacion/chat) con 403 sin acción si falta/falla; verificar con `curl` sin token → 403 sin cambios y con token → 303 como hoy.

## 4. Integración y QA humano

- [x] 4.1 Agregar tests `test/whitelist-flujo.test.mjs` (válido/inválido/duplicado/firma/honeypot) y `test/admin-csrf.test.mjs` (token + origen); verificar con `npm test` en verde.
- [ ] 4.2 QA en Safari iOS + desktop: enviar válido (crea 1, confirmación visible), inválido (error español con CSS y foco), doble-clic (1 fila), refresh tras 303 (0 filas nuevas); verificar contra DB labserv001 que `requests` crece de a 1 y `form_keys` se purga.
