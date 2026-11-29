# Design

## Context

- Astro 5 con `output: server`. `DISCORD_INVITE_URL` ya usa `astro:env/server` con schema (cambio add-discord-redirect-endpoint, verificado con `tsc` + `astro sync`).
- Inventario completo de `process.env` en `www/src`: `index.astro` (SERVERS_JSON, TWITCH_CHANNEL), `admin/index.astro` (SERVERS_JSON), `directo.astro` (TWITCH_CHANNEL), `Base.astro` (UMAMI_*), `middleware.ts` (ADMIN_USER, ADMIN_PASSWORD_HASH, PUBLIC_ONLY), `lib/applier.ts` (APPLIER_URL, APPLIER_TOKEN), `lib/overlay.ts` (OVERLAY_TOKEN), `lib/db.ts` (DB_PATH), `lib/twitch-chat.ts` (TWITCH_CHANNEL).
- Tests `test/db|chat|chat-ingest.test.mjs` (node puro) importan `src/lib/db.ts` y `src/lib/twitch-chat.ts` directamente. Ver proposal para motivación.

## Goals / Non-Goals

**Goals:**

- Todo lector de entorno en runtime Astro usa valores tipados del schema.
- Semántica runtime idéntica: mismos nombres, mismos defaults, mismos fallbacks.

**Non-Goals:**

- No migrar `lib/db.ts`, `lib/twitch-chat.ts`, `scripts/`, `test/` (fuera del runtime Astro).
- No agregar `@types/node` ni cambiar firmas (`loadServidores`, `loadCanal` ya aceptan `string | undefined`).
- No cambiar compose/`.env.example` (nombres y defaults no cambian).

## Decisions

1. **Schema: una entrada por variable, `context: server`, `access: secret`, `optional: true`, sin `default`.**
   Rationale: `secret` la mantiene fuera del cliente; `optional` porque el runtime docker las inyecta y el código ya degrada sin ellas (estados vacíos, 503, 404/401). Los defaults quedan en el código donde ya están (`||`, `??`), no en el schema — moverlos cambiaría el valor observado por el código actual en casos borde (p. ej. `DB_PATH` ni siquiera entra al schema).
2. **Migran: 4 `.astro` + `middleware.ts` + `lib/applier.ts` + `lib/overlay.ts`.**
   Rationale: todo ese código solo se importa desde runtime Astro (páginas, endpoints, middleware), donde `astro:env/server` resuelve. Verificado el grafo de imports: ningún test importa `applier` ni `overlay`.
3. **Quedan con `process.env`: `lib/db.ts` (DB_PATH) y `lib/twitch-chat.ts` (TWITCH_CHANNEL).**
   Rationale: los tests node los importan directo y `astro:env/server` es un módulo virtual irresoluble fuera de Astro — migrarlos rompería `npm test`. Ambas variables siguen existiendo con el mismo nombre; solo el lector queda sin tipar. Alternativa (loader de node para mockear `astro:env`) rechazada por invasiva.
4. **Sin validación de formato en el schema (solo `string`).**
   Rationale: el código ya valida donde importa (p. ej. `loadCanal` filtra el canal, el endpoint valida redirección con try/catch). Validar en el schema duplicaría reglas y podría tumbar el arranque por un valor que hoy se degrada con gracia.

## Risks / Trade-offs

- [Risk] `astro:env` valida secrets en build/dev; una requerida faltante tumbaría el arranque → Mitigation: todas opcionales; `astro build` ya verificado con y sin vars.
- [Risk] Doble convención (`astro:env` en runtime Astro, `process.env` en lib compartida con tests) → Mitigation: comentario en `db.ts`/`twitch-chat.ts` explicando por qué no migran.
- [Risk] `astro sync` necesario para regenerar tipos tras tocar el schema → Mitigation: tarea de verificación incluye `astro sync` + `tsc`.

## Migration Plan

1. Deploy normal: sin cambios de env/compose, comportamiento idéntico.
2. Rollback: revertir los imports (el schema solo no afecta runtime).
