# Design

## Context

Ver `proposal.md - Why`. Estado actual: repo `minecraft` con `server/`, `www/`, `admin/`, `docs/`; no existe `channel/`. El disco Persist está en `/mnt/Persist` (symlink `~/0_Projects -> /mnt/Persist/0_Projects`); `~/disks/Persist/...` no existe. `3_iTube/` ya existe con `channels/`, `lives/`, etc., pero no `otro-server`. La web ya enlaza a YouTube como fallback (dialog FAQ + tutorial), con tono Tijuana casual y sistema visual Silkscreen + Inter. Restricción: este change es solo setup — no crea el canal en Google ni sube nada.

## Goals / Non-Goals

**Goals:**
- Dar un `channel/` autoexplicativo que cualquier operador pueda usar para dar de alta el canal sin adivinar medidas ni redactar desde cero.
- Separar bytes commiteados (KB/MB pequeños) de video (GB) por construcción: symlink + gitignore.
- Reutilizar identidad existente (logo/cover de la web) en vez de rebrandear.

**Non-Goals:**
- Crear el canal en youtube.com, reservar handle, ni verificar por teléfono (lo hace un humano con el checklist).
- Pipeline de edición/render (DaVinci, obs recordings) ni automatizar uploads vía API.
- Cambiar `www/` para enlazar al canal (change futuro).

## Decisions

- **Layout `channel/` en raíz: `brand/`, `copy/`, `checklists/`, `videos` + `README.md`.**
  Alternativa considerada: meterlo en `docs/youtube/`. Se descarta porque `docs/` es referencia del server; `channel/` es espacio operativo con assets binarios y convenciones propias. Sigue el patrón `server/` vs `www/` vs `admin/` del repo.
- **Symlink absoluto `channel/videos -> /mnt/Persist/0_Projects/3_iTube/otro-server`.**
  Alternativa: symlink relativo vía `~/0_Projects/...` o variable de entorno. Se elige absoluto a `/mnt/` porque `~/0_Projects` es a su vez un symlink y la doble indirección se rompe en otros hosts; el path absoluto es grepeable y el README documenta el fallback si el disco no está montado. El symlink se commitea, el contenido no (gitignore `channel/videos/` + externo con su propio README).
- **Externo con `raw/`, `projects/`, `exports/` fijos.**
  Alternativa: carpeta plana. Se elige fija para que la convención de nombres `YYYY-MM-DD_serie_titulo` funcione sin reorganizar después; `exports/` es lo único que eventualmente se sube.
- **Brand: fuentes editables + exports finales, con presupuesto.**
  Profile `800x800 PNG`, banner `2560x1440 ≤6MB` con zona segura `1235x338`, thumbnails `1280x720 <2MB`. Alternativa: solo PNG finales. Se guardan fuentes (SVG/XCF/prompt + comando) para regenerar sin depender de la herramienta que los generó; cada carpeta lleva su `README.md` de producción. Presupuesto total commiteado `channel/brand/` ≤15MB para no inflar clones.
- **Copy en español tono Tijuana casual, heredado de la web.**
  Alternativa: texto neutro nuevo. Se reutiliza voz existente (`tijuana-casual-tone`) para que About/descripciones suenen al mismo server; `channel/copy/about-es.md` ≤1000 caracteres (límite de YouTube) y `upload-defaults.md` declara audiencia no-infantil por defecto (gameplay con chat) salvo que un video lo requiera.

## Risks / Trade-offs

- [Disco no montado → `channel/videos` roto] → Mitigación: `channel/README.md` con comando de verificación `readlink + ls`; tasks crean el dir externo y validan mount antes del symlink.
- [Handle `@OtroServer...` ocupado] → Mitigación: `copy/channel-info.md` lleva 1 propuesto + 2 alternos; el checklist ordena verificar disponibilidad antes de imprimir assets con handle.
- [YouTube cambia medidas/zona segura] → Mitigación: la spec fija medidas 2026 conocidas pero el banner guarda márgenes generosos y la guía de recorte; actualizar es solo re-export.
- [Video pesado commiteado por error] → Mitigación: gitignore + `git status` limpio como criterio de tasks; pre-commit manual (no hook global) documentado en checklist.
- [Divergencia visual web vs canal] → Mitigación: brand deriva de tokens/colores de `www-site` (Silkscreen/Inter, verdes), no paleta nueva; se anota como deuda revisar cuando la web cambie.

## Migration Plan

1. Crear `/mnt/Persist/0_Projects/3_iTube/otro-server/{raw,projects,exports}` + README externo (idempotente, `mkdir -p`).
2. Crear `channel/{brand,copy,checklists}/` + READMEs, generar profile/banner/thumbnails, escribir copy y checklists.
3. Crear symlink `channel/videos`, agregar gitignores (`channel/videos/`, `*.mp4/mov/braw` bajo `channel/` salvo demos), commit.
4. Validar: `readlink channel/videos`, `git status --porcelain` limpio de video, `identify`/`file` de medidas, `openspec validate --strict`.
5. Rollback: borrar symlink + `channel/` (un commit revierte); el dir externo se deja (no afecta repo).

## Open Questions

- Ninguna que bloquee specs o tasks. La disponibilidad del handle y el número de teléfono de verificación solo se saben al dar de alta el canal (humano, fuera de este change).
