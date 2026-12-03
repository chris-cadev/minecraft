# Design

## Context

Ver `proposal.md` (Why). Estado actual: 24–27 coincidencias de `amig*` en `www/src` (la mayoría en copy visible). Distribución auditada:

- `index.astro` meta (title + description): "Guía para amigos" x2 — redundante, quitar.
- `Header.astro`: "Solo para amigos · Con whitelist" (visible en todas las páginas) — principal fuente de sobreuso.
- `Hero.astro`: "solo para amigos" + insignia "No la compartas fuera del grupo" (esta sí necesaria) + "Mundos con whitelist" (ya neutra, modelo a seguir).
- `Discord.astro`: "Mundos entre amigos" — cambiar, conservar "Solo con invitación".
- `Tutorial.astro` paso 0: "solo entran amigos" — cambiar a whitelist.
- `RulesFaq.astro`: "Normas entre amigos" / "Dudas de amigos" — cambiar a "Normas de convivencia" / "Dudas frecuentes".
- `PluginsTeaser.astro` + `plugins.astro`: "cofres que solo abren tus amigos", "Ir a ver a amigos", "sumar amigos", "amigos por nombre", "tus amigos de siempre" — reescribir a "personas que autorices / otros jugadores", salvo comando literal `/bp friends`.
- `ServerGrid.astro`: `mundos entre amigos` — cambiar a "mundos privados".
- `support.astro`: "lista de amigos (whitelist)", "su dueño y sus amigos" — cambiar a "lista de acceso", "personas que autorice"; conservar "No publiques direcciones fuera del grupo".
- `terms-of-service.astro` (5x), `privacy-policy.astro` (1x): concentrar en 1 mención necesaria por página.
- Sin menciones (no tocar): `ayuda.astro`, `donar.astro`, `directo.astro`, `bonito.astro`, `404.astro` — verificado.

Restricción: solo copy en `.astro` (textos, `title`, `description`). Sin cambios de rutas, estilos, lógica o componentes.

## Goals / Non-Goals

**Goals:**
- Bajar de ~24 a <= 8 coincidencias visibles, todas justificadas.
- Regla clara conservar-vs-reemplazar aplicable por página sin re-diseñar.
- Mantener tono Tijuana y SEO en español.

**Non-Goals:**
- No reescribir todo el copy ni cambiar voz del sitio.
- No tocar `presencia-client.ts`, `db.ts`, `global.css`, `whitelist.ts` (comentarios/código, no copy visible).
- No cambiar navegación, anchors, tests o analítica.

## Decisions

**Decisión 1: Conservar "amigos/grupo" solo en 4 contextos.**
- Privacidad/no-compartir: Hero insignia, Tutorial 3C "No compartas la dirección fuera del grupo", support "No publiques direcciones fuera del grupo", terms "no compartas fuera del grupo".
- Whitelist/acceso explicado una vez por página legal/ayuda.
- Discord "Solo con invitación" (confianza).
- Comando literal `/bp friends` (no se puede renombrar).
- Alternativa descartada: eliminar 100% — perdería la señal de "servidor privado de confianza" que sí convierte y explica la whitelist.

**Decisión 2: Sustituciones fijas por superficie.**
- Header tagline → `Servidor privado · Con whitelist`.
- Hero subtítulo → `Hola, este es un servidor privado. Te decimos…`.
- Meta `/` → `Entra a Otro Server de Minecraft · Guía paso a paso` / `Guía en español… con whitelist`.
- Discord detalle → `Solo con invitación · Español · Con whitelist`.
- Tutorial paso 0 → `…mundo privado con whitelist: solo entra quien tiene acceso.`.
- Divisores FAQ → `Normas de convivencia` / `Dudas frecuentes`.
- Plugins descripciones → `cofres que solo abren las personas que autorices`, `Ir a ver a otro jugador`, `añadir personas por nombre`.
- ServerGrid → `Tenemos N mundo(s) privados`.
- Support → `lista de acceso (whitelist)`, `su dueño y las personas que autorice`.
- Terms → `servidor privado con whitelist`, heading `Grupo privado, con whitelist`, `guía privada del grupo`, `Mundos privados sin SLA`.
- Privacy → `guía privada del grupo`.
- Alternativa descartada: usar "comunidad" — suena a servidor público grande, no a grupo privado.

**Decisión 3: Edición solo-copy, por página, sin refactor.**
- Un edit por archivo `.astro`, verificando `title`/`description` y snapshot visual. Más rápido de revisar que un codemod y evita tocar código.
- Alternativa descartada: script de reemplazo global — riesgo de tocar comandos y comentarios.

## Risks / Trade-offs

- [Riesgo] Quitar "amigos" del `title` meta baja coincidencia SEO para "minecraft con amigos" → Mitigación: conservar una mención en terms + lenguaje "privado/whitelist" que ya posiciona la intención.
- [Riesgo] Reescribir plugins confunde la feature `friends` de BlockProt → Mitigación: mantener `/bp friends` literal y explicar como "personas que autorices por nombre".
- [Riesgo] Inconsistencia si un archivo queda sin editar → Mitigación: grep final `amig` debe dar <= 8 y checklist por página en tasks.

## Migration Plan

- Cambio atómico de copy en una sola rama; sin flags ni rollback especial (revert de textos).
- Validación: `rg -i amig www/src` + `bun run check` + build + revisión visual de `/`, `/plugins`, `/support`, `/terms-of-service`.
