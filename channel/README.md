# channel/ — operación del canal "Otro Server de Minecraft"

Kit administrable para dar de alta y mantener el canal de YouTube.
Tono: español, Tijuana casual (igual que la web).

## Qué va aquí (se commitea)

- `brand/` — identidad lista para subir: profile, banner, thumbnails + fuentes editables. Presupuesto total ≤15MB.
- `copy/` — textos listos para pegar en YouTube: nombre, handle, About, links, keywords, defaults de subida.
- `checklists/` — alta del canal y convención de nombres.
- `AGENTS.md` — mapa para agentes (dónde está cada cosa, reglas, comandos).
- `README.md` (este archivo).

## Qué NO va aquí (disco externo)

- `videos` → symlink a `/mnt/Persist/0_Projects/3_iTube/otro-server/` (raw, projects, exports).
- El symlink se commitea; el contenido no (gitignored).
- Si el disco no está montado: `readlink channel/videos && ls channel/videos/` debe resolver; si no, monta `/mnt/Persist` primero.

## Orden de uso

1. Sigue `checklists/alta-canal.md`.
2. Sube `brand/profile/profile-800.png` y `brand/banner/banner-2560x1440.png`.
3. Pega `copy/about-es.md`, `copy/links.md` y configura defaults de `copy/upload-defaults.md`.
4. Guarda video nuevo en `videos/` con nombres de `checklists/naming.md`.
