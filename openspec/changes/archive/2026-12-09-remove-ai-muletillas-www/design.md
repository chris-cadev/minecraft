# Design

## Context

Ver propuesta (`proposal.md` – Why) y specs (`specs/www-site/spec.md`). Estado actual en `www/src`: ~43 usos de `—`/`–` (títulos con `— Guía privada`, listas `**X** — …`, estados Donar con `—`), más `Además` en 2 descripciones y `robusto` en un comentario. No hay `**Etiqueta:**` ni restos de conversación hoy, pero se blindan por spec. La voz Tijuana (`tú`/`nosotros`, `banda`, `tranqui`) y el glosario (`nick`, `mundos`, `Pedir acceso`) ya están fijados por cambios previos y no se tocan. Sitio Astro SSR, sin i18n: el copy vive inline en `.astro`/`.ts`.

## Goals / Non-Goals

**Goals:**
- Barrido completo y verificable de `www/src` que deje cero marcas de IA según los greps del spec, sin cambiar significado, rutas ni estilos.
- Reescrituras que suenen humanas y tijuanenses, no solo borrar la raya.

**Non-Goals:**
- No cambiar tono, glosario, información de versión (`última estable… ahora 1.21`) ni conteos.
- No tocar `server/`, `docs/`, comentarios de código ni placeholders admin `—`.
- No agregar linter, pre-commit ni CI nueva en este cambio.

## Decisions

- **Reemplazo por función, no borrado ciego.** Cada `—` se clasifica: aposición → coma o paréntesis; remate/explicación → dos puntos o punto y seguido; lista `**X** — …` → `**X:** …` o coma. Alternativa (reemplazar todo por `-`) descartada: el guion medio con espacios se lee igual de artificial en español.
  - Títulos: `Nombre — Guía privada Minecraft` → `Nombre · Guía privada Minecraft` (ya usado en `admin/index.astro` con `·`, un solo patrón en todo el sitio).
  - Estados Donar (`Aún $0 de X — sé el primero…`) → dos frases con punto (`Aún $0 de X. Sé el primero…`).
  - Rangos se quedan con `–` (`1–2 semanas`, `3–16 caracteres`).
- **Verbos/adjetivos → concreto.** `robusto` en comentario se deja (fuera de copy visible); `Además` inicial en `PluginsTeaser`/`plugins.astro` se quita uniendo frases; `exploramos` en Tutorial se conserva porque es verbo literal del juego, no metáfora de IA (`explorar un tema`).
- **Verificación con grep, no con tests nuevos.** Tres greps (rayas, lista ES, lista EN/formatos) cubren todo el spec y se documentan en tasks para reuso manual. Alternativa (test Vitest que lea `.astro`) descartada: el repo ya tiene `www/test`, pero parsear Astro en test es frágil y sobra para un barrido de copy puntual.

## Risks / Trade-offs

- [Riesgo] Reescritura cambia matiz o rompe string que un test aserta → Mitigación: correr `bun test` / `astro check` en `www/` y actualizar snapshots solo con el nuevo texto aprobado.
- [Riesgo] `—` en `partes.join(' — ')` (notas admin) parece copy visible → Mitigación: es separador interno de notas en `api/admin/decide.ts`, no renderiza título público; se deja y se anota como excepción.
- [Trade-off] `·` en títulos vs SEO/exactitud histórica → se acepta: un separador único es más consistente y sigue legible por buscadores.

## Migration Plan

1. Editar copy en `www/src` por grupos (títulos, Donar, listas plugins, avisos versión).
2. Correr los tres greps hasta cero + `bun test` en `www/`.
3. Rollback: revert del commit (solo texto, sin migraciones).

## Open Questions

Ninguna — las excepciones (`–` en rangos, `—` en celdas admin vacías) ya quedaron fijadas en el spec.
