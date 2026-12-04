# Proposal

## Why

No hay canal oficial de "Otro Server de Minecraft": los clips viven en Twitch/Discord y se pierden, y no existe un lugar para recopilaciones y videos de principiantes que alimenten a la web (`www-site` ya enlaza a YouTube como fallback). Crear el canal exige tener lista la identidad (profile, banner), los textos (nombre, About, links) y dónde van los videos pesados sin inflar el repo.

## What Changes

- Nuevo directorio admin `channel/` en la raíz del repo para operar el canal, separado del server y la web.
- Symlink `channel/videos -> /mnt/Persist/0_Projects/3_iTube/otro-server` (disco externo). Solo video crudo/editado va ahí; todo lo demás vive en `channel/` y se commitea.
- Kit de identidad listo para subir a YouTube: profile picture, banner con zona segura, y plantillas de thumbnails para recopilaciones/gameplay/tutorial.
- Copy listo para pegar en los formularios de YouTube: nombre del canal, handle propuesto, descripción About (ES), links oficiales (web, Discord, Twitch), palabras clave, idioma/país, y defaults de subida (títulos, descripción base, tags, visibilidad, audiencia infantil).
- Checklist operativo: crear canal, verificación, subir identidad, completar About/links, primer upload de prueba, y convención de nombres de archivos y series.
- Reglas de higiene: `videos/` nunca se commitea; assets fuente editables + exports finales conviven en `channel/` con presupuesto de peso explícito.

## Capabilities

### New Capabilities

- `youtube-channel`: presencia oficial en YouTube de Otro Server — estructura `channel/`, symlink a almacenamiento externo solo-video, identidad visual subible (profile/banner/thumbnails), copy de formularios y About, y checklist operativo. Dueña de los requisitos de layout, assets, textos y flujo de alta de canal.

### Modified Capabilities

- Ninguna. No cambian REQUIREMENTS de `www-site`, `whitelist` ni otras specs existentes.

## Impact

- Nuevo `channel/` en el repo (docs, `brand/`, `copy/`, `checklists/`); `channel/videos` es symlink gitignored hacia `/mnt/Persist/0_Projects/3_iTube/otro-server` (a crear).
- Nuevo dir externo `/mnt/Persist/0_Projects/3_iTube/otro-server/` solo para video (crudo, proyectos, exports grandes); nada de código.
- Sin cambios a `server/`, `www/`, whitelist, túneles ni deploy. La web podrá enlazar al canal después, fuera de este change.
