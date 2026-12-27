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

## Programar una subida

La fecha de publicación se escribe en el `.meta.toml`, junto al mp4, dentro de `[video]`:

```toml
publish_at = "2027-01-15 18:00"        # vacío = subir de inmediato
timezone = "America/Tijuana"           # default; se resuelve a -08:00 / -07:00 según la fecha
```

Flujo:

1. `mise run channel:pick` → *Programar video (fecha del .toml)* (o *Generar metadata* y edita el `.toml` en nvim).
2. Elige el render y confirma la fecha, la hora y la privacidad `private`. El sistema sube el video de inmediato con `publishAt`; YouTube lo hace público solo en esa fecha, sin cola ni estado local.
3. Para subir sin fecha, elige *Subir video de exports/ (inmediato)*: si el sidecar tiene `publish_at`, la TUI avisa antes de ignorarlo.

Comandos:

- `mise run channel:schedule <mp4> --from-file <meta.toml>` — subir con `publishAt` desde terminal.
- `mise run channel:schedule:doctor` — revisa binario, credenciales y videos.
- `docker compose -f channel/docker-compose.yml build` — construye la imagen del uploader de un solo uso.
- `bash channel/scripts/install-uploader.sh` — instala `youtubeuploader v1.26.0` con SHA-256 verificado.
- `cd channel && pdm run python scripts/test_queue.py` — pruebas locales, sin tocar YouTube.

Durante la subida, el backend re-emite el progreso del binario como `progreso: N%` en stderr: la misma barra de la TUI sirve para la subida manual y para la programada. El compose corre con tu UID/GID (non-root) para poder leer el token `0600`.

El `.meta.toml` manda en **qué** quieres publicar y **cuándo**; YouTube conserva el `publishAt` y es el único registro de lo publicado (junto con YouTube Studio / `manage.py list`). No hay base local ni guarda de duplicados: antes de reintentar una subida, revisa el canal. El token y las credenciales siguen siendo host-only en `.secrets/` y nunca se commitean.

Antes del primer uso real: `mise run channel:auth` y luego `mise run channel:token:export`. El exportador reutiliza el **mismo** `client_secrets.json` y el **mismo** refresh token: solo traduce `token.json` (formato google-auth) a `youtubeuploader.token.json` (formato `oauth2.Token` de Go, con `access_token`). El binario acepta client `installed` o `web`; con el token cache ya armado no corre su propio login ni pide scopes extra. `mise run channel:schedule:doctor` verifica todo esto.
