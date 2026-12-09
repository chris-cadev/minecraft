# Design

## Context

Ver `proposal.md - Why`. Estado: `channel/` existe (brand, copy, checklists, symlink `videos/` al disco externo, ambos `raw/` y `exports/` vacíos). `mise.toml` corre tasks como `run = "bash <script>"`. Runtimes disponibles: bun 1.4.4, node 26, python 3.15, más `fzf`/`ffprobe` del sistema. No hay nada de Google API en el repo (verificado por grep). Canal ya creado: `@OtroServerMC`.

## Goals / Non-Goals

**Goals:**
- Una sola TUI para ambos caminos (local + remoto) con el mismo login.
- Metadata siempre sale de `channel/copy/` y `naming.md`, nunca hardcodeada.
- Secretos con el mismo tratamiento que el resto del repo (host-only, gitignored).

**Non-Goals:**
- Programar subidas (scheduling) o subidas en batch — selección simple, un video por corrida.
- Edición de video, renders o thumbnails automáticos — el TUI consume `exports/` y `brand/thumbnails/` tal cual.
- Publicar el TUI como paquete — corre desde el repo con bun.

## Decisions

- **Ink + bun para la TUI en `channel/tui/`, python solo para la API.**
  Alternativa: todo en python (Textual) o todo en bash+fzf. Ink gana porque la interfaz es un flujo comando-orientado (lista → form → confirm → progreso), que es su punto fuerte frente a OpenTUI (multi-panel persistente, +10MB binario, overkill aquí); fzf no da formularios. Python queda solo donde Google lo exige (`google-api-python-client`), invocado como subproceso; Ink 7.1+ trae `suspendTerminal()` para cederle la TTY al hijo.
- **Scope OAuth `youtube` completo desde el primer auth.**
  Alternativa: empezar con `youtube.upload` y ampliar después. Se descarta porque el token chico no sirve para el camino de vuelta y obligaría a re-loguear a todos; pedir `youtube` una vez cubre upload + manage.
- **Snippet completo en cada update + lectura previa.**
  La API no acepta patch parcial de metadata: `manage.py` siempre hace `videos.list` del id, modifica el campo pedido y re-envía el snippet íntegro. Así corregir el título nunca borra la descripción.
- **Secretos: `channel/.secrets/` gitignored (client_secrets.json + token.json), documentado en `api-setup.md`.**
  Alternativa: `~/.config/otro-server/`. Se elige dentro de `channel/` para que `readlink`/`ls` y el checklist lo encuentren junto al proyecto, con el mismo patrón host-only que `www/.cloudflare/`. Nunca se commitea ni se imprime.
- **Borrado implementado pero con doble confirmación tecleada.**
  Alternativa: dejar delete fuera del MVP. Se incluye porque la spec lo pide, pero la segunda confirmación exige teclear (no solo Enter) para que sea difícil por accidente.

## Risks / Trade-offs

- [Google Cloud sin configurar → nada funciona] → Mitigación: `channel/checklists/api-setup.md` paso a paso (proyecto, habilitar API, consentimiento, client Desktop); `channel:auth` valida el secreto y falla con mensaje útil si falta.
- [Cuota API 10k/día] → Mitigación: upload 1600 u + operaciones de 1–50 u; uso humano sobra; `manage.py` pagina `videos.list` (50 por página, 1 u c/u).
- [bun/Ink pesan (~64–80MB con node_modules)] → Mitigación: `channel/tui/node_modules/` gitignored, `bun install` local; el repo solo versiona fuentes.
- [Uploads largos e interrupciones] → Mitigación: resumable upload con reintentos; la URL solo se muestra tras confirmación del servidor.
- [Token revocado/expirado a mitad de sesión] → Mitigación: todo fallo de auth dice "re-corre `mise run channel:auth`" y la TUI no muestra datos falsos.

## Migration Plan

1. Crear `channel/tui/` (bun + Ink), `channel/scripts/*.py`, checklists `api-setup.md`, tasks `channel:auth`/`channel:pick`.
2. Operador: sigue `api-setup.md`, corre `channel:auth` (browser una vez), verifica token guardado y `git status` limpio de secretos.
3. Prueba: `channel:pick` contra `exports/` vacío (mensaje guía), luego con un mp4 de prueba; subida en Privado; manage contra el canal real (listar + cambiar privacidad de ida y vuelta).
4. Rollback: borrar `channel/tui/`, `channel/scripts/`, tasks (un commit); revocar el OAuth client en Google Cloud; el canal y el repo quedan intactos.

## Open Questions

- Ninguna que bloquee specs o tasks. Si Google cambia cuotas o el flujo de consentimiento, se ajusta `api-setup.md` sin tocar el diseño.
