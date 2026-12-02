# Design

## Context

See `proposal.md` (Why) and `specs/www-site/spec.md` (what). Current state verified in code: `ServerGrid.astro` derives group titles by stripping " java"/"bedrock" (`tituloGrupo`), drops `insignias` (which already carry the per-entry `version` from `servidores.ts:70-73`), and renders a global `.version-aviso` banner; `Trafico.astro` variante `grafica` has no visible caption or unit (aria-only); the intro is one 4-idea `.descripcion`; `mundos.test.mjs:144-158` pins paragraph length and keyword counts. `flatten-server-address-rows`, `add-presence-traffic-indicator` and `compress-worlds-section` are unarchived and own the current shape.

## Goals / Non-Goals

**Goals:**
- Each world block explains itself to a first-time player with zero prior context.
- No data or config-schema changes: version and titles resolve from already-parsed fields.
- The stacked unarchived deltas still archive cleanly after this one.

**Non-Goals:**
- No changes to presence writer, pings, `SERVERS_JSON` schema, admin, or visual tokens.
- No new pages or nav: this is a reframe of the existing section, not new surface.

## Decisions

1. **Title resolution as a fallback chain, not a single source.** Order: (1) entry `name` already mode-shaped ("Mundo …") wins as-is; (2) known `backend` id maps to its mode label; (3) current derived title. Rationale: works whether prod gets renamed in config or not, so the plan does not block on the prod `.env` answer. Alternative (new `modo` field in `SERVERS_JSON`) rejected: schema change plus a host-only prod edit for what a fallback covers. The backend→label map is filled after inspecting prod names (tasks).
   - **Confirmado contra prod (tarea 1.1):** backends `principal` ("Supervivencia Java/Bedrock") y `creativo` ("Creativo Java/Bedrock"). Decisión: mapa en código `principal → "Mundo supervivencia"`, `creativo → "Mundo creativo"`, sin rename en config (los `name` se usan en admin y presencia tal cual).
   - **Versiones en prod son fallback** (`"Java · Última versión"` / `"Bedrock"`, sin `version` explícita): para que la línea por grupo muestre el número real, se fija `"version": "1.21"` en las entradas Java del `.env` de prod (edición host-only de valores, sin tocar esquema ni secretos) antes de verificar la tarea 2.1.
2. **Version per group plumbed from existing data.** `GrupoServidor` gains the version string taken from the group's Java entry `insignia` (fallback: first entry), rendered as one line under the `h3`. Rationale: the parser already produces it; rendering is the only missing step. The global `.version-aviso` thins to the warning only ("no actualices hasta el aviso en Discord") so it is not repeated per world.
3. **Visible graph caption + unit, no double-read.** Variante `grafica` gains a short visible caption ("Gente adentro, hoy por hora") and a visible "adentro" unit by the numbers; the `sr-only` summary is trimmed to the state sentence so screen readers hear each fact once. Rationale: the information already exists aria-only; this moves the minimum to the visual layer.
4. **Intro as three one-idea lines, same keywords.** The `.descripcion` paragraph becomes a 3-item list (whitelist por nick / dirección por Discord / Java y Bedrock entran igual); `.nota-conexion` is untouched because `AVISO_CORTO` must stay literal. Rationale: keeps every keyword exactly once while making each line glanceable.
5. **Test rewrite, not deletion.** `mundos.test.mjs` keeps its intent with new assertions: keyword counts across the new structure, per-line length cap, caption presence + shortness, one version line per group, warning exactly once. Rationale: the caps were the mechanism that kept microcopy minimal; removing them reopens the wall-of-text drift.

## Risks / Trade-offs

- [Riesgo] Tres deltas sin archivar tocan esta sección → Mitigación: este delta nombra la base (código implementado hoy) y la reconciliación se hace en archive, no en apply.
- [Riesgo] Prod `name`/`backend` aún desconocidos → Mitigación: la cadena de fallback funciona en los tres casos; la tarea 1 lo confirma antes de codificar títulos.
- [Riesgo] Repetir la advertencia de versión por grupo → Mitigación: la advertencia vive solo en la línea global; el grupo solo lleva el número.
- [Trade-off] Recuperar ~2 líneas visibles por mundo a cambio de escaneo → se acepta: el QA demuestra que la compresión actual confunde al jugador nuevo.

## Migration Plan

- Deploy atómico con el resto del landing (mismo flujo `www:build` → `www:push` → `www:deploy`); sin migración de datos.
- Rollback: revert del change.
- Verificación: `npm run build`, `node test/mundos.test.mjs`, recorrido 1280px + 390px de la sección con conteo de palabras-clave.

## Open Questions

- Ninguna que cambie specs o tareas: la fuente de títulos se confirma en la tarea 1 y la cadena de fallback cubre todos los resultados.
