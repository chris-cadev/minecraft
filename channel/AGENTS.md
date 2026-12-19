# AGENTS.md — channel/ (YouTube "Otro Server de Minecraft")

Kit operativo del canal. Tono: español, Tijuana casual (igual que la web).

## Mapa

- `README.md` — orden de uso para humanos (alta → identidad → copy → videos).
- `brand/` — identidad lista para subir + fuentes regenerables:
  - `brand/profile/profile-800.png` (+ `README.md`) — foto de perfil 800×800.
  - `brand/banner/banner-2560x1440.png` (+ `README.md`, `preview-tv/desktop/mobile.jpg`) — banner, zona segura 1235×338 centrada.
  - `brand/thumbnails/thumb-<recopilacion|gameplay|tutorial>-1280x720.png` (+ `README.md`, `ejemplo-recopilacion.png`) — plantillas; logo solo como watermark pequeño (128px, 40%) abajo-derecha.
  - `brand/elementos/` — piezas sueltas para editores: logo original + escalado, `colores.txt`, `fuentes.md`.
  - `brand/generate.py` — **fuente de verdad**: regenera profile, banner, previews y thumbnails. Uso: `python3 channel/brand/generate.py` (requiere Pillow; fuentes NotoSans-Bold del sistema, en web Silkscreen/Inter).
- `copy/` — textos listos para pegar en YouTube Studio:
  - `channel-info.md` (nombre, handle propuesto + 2 alternos), `about-es.md` (≤1000 caracteres), `links.md` (web confirmada `https://mc.chrislabs.net`; Discord/Twitch desde env vars de producción, nunca inventar), `keywords.txt`, `upload-defaults.md`.
- `checklists/` — `alta-canal.md` (crear → verificar teléfono → identidad → About/links → video privado de prueba), `naming.md` (patrón `YYYY-MM-DD_serie_titulo`, series `recopilacion|gameplay|tutorial`).
- `videos` — **symlink** a `/mnt/Persist/0_Projects/3_iTube/otro-server/` (`raw/`, `projects/`, `exports/` + README). Acceso rápido al video sin ocupar el disco del repo.
- `scripts/` — backend python de YouTube Data API v3 (scope `youtube`): `auth.py` (login una vez), `upload.py` (resumable + URL final), `manage.py` (`list/get/privacy/metadata/thumbnail/delete`), `local_list.py` (metadata ffprobe en JSON), `prefill.py` (título/descripción/tags desde `naming.md` + `copy/`, sin hardcode; `--chapters` acepta `.edl`/`.csv` de Resolve, `.txt` o video), `resolve_markers.py` (convierte exports de Resolve a `HH:MM:SS Título`, stdlib sin dependencias), `pick.sh` (lanza la TUI). Deps python vía PDM (`channel/pyproject.toml` + `pdm.lock`; `pick.sh` y las tareas `channel:*` ya corren dentro del venv).
- `tui/` — TUI Ink + bun (`src/index.tsx`, `src/components.tsx`; `node_modules/` gitignored): vista local (lista `exports/` con filtro `/` + formulario con contadores YT + confirmación + barra de progreso) y vista remota (lista del canal + privacidad/metadata/thumbnail/borrar con doble confirmación). Teclas: `↑↓` elegir, `1-9` atajo, `/` filtrar, `Enter` confirmar, `Esc` volver/limpiar filtro. Copy en español claro (sin `difusa`/`VLM`/`dry-run` visibles; `sobrescribir` unificado). Corre con `bun run src/index.tsx` o `mise run channel:pick`.
- `checklists/api-setup.md` — guía Google Cloud (proyecto → habilitar API → consentimiento → client Desktop → login). Sin esto nada de subida/gestión funciona.
- `.secrets/` — `client_secrets.json` + `token.json` (flujo manual) y `youtubeuploader.token.json` (ruta programada). Host-only, gitignored, nunca se commitea ni se imprime.
- `queue/config.toml` — configuración de la cola (`lead_hours`, zona por defecto y cómo corre el uploader: `docker` o `binary`). Se commitea; el estado NO vive aquí.
- `.state/queue.sqlite` + `.state/queue.log` — estado y registro de la cola. Gitignored, se crean solos.
- `scripts/upload_queue.py` — backend de subidas programadas: `list --json`, `add --from-file`, `cancel`, `status`, `tick`, `doctor`. Lee `publish_at`/`timezone` del sidecar, resuelve el offset con `zoneinfo`, escribe SQLite y delega el MP4 a `youtubeuploader` con `publishAt` + `privacyStatus=private`.
- `scripts/install-uploader.sh` — instala `porjo/youtubeuploader v1.26.0` en `.bin/` verificando SHA-256 contra el `checksums.txt` del release (nunca `latest`).
- `scripts/test_queue.py` — pruebas stdlib con stubs: defaults del sidecar, DST, idempotencia, fecha vencida, cancel, `tick` y reconciliación. No contacta YouTube.
- `Dockerfile` + `docker-compose.yml` — imagen de un solo uso con el binario fijado; sin puertos, sin socket de Docker, non-root. `videos/`, `.secrets/` y `.state/` se montan en runtime.

## Reglas

- Solo video va al disco externo (`videos/`). Todo lo demás vive aquí y se commitea.
- Presupuestos: banner ≤6MB, thumbnails <2MB c/u, `channel/brand/` total ≤15MB.
- YouTube: fotos 800×800, banner 2560×1440, thumbnails 1280×720. Títulos 2–4 palabras.
- Fuente visual base: `www/public/logo.png` (bloque hierba pixel-art 64×58) + paleta de la web (`#0e130e`, `#121713`, `#1d2a18`, verde `#9fd08a`).
- Si cambias medidas/colores/layout, edita `brand/generate.py`, re-ejecuta, revisa visualmente y actualiza el `README.md` de la carpeta tocada.
- Subidas programadas: **TOML = intención** (`publish_at` y `timezone` bajo `[video]`), **SQLite = estado**. No migrar la fecha al TOML como base de datos ni duplicar la regla de zona en la TUI.
- `publish_at` vacío conserva el flujo actual: `upload.py`/`manage.py` ignoran los campos nuevos y suben de inmediato como `private`.
- El uploader programado **reutiliza** el `client_secrets.json` y el refresh token de `channel:auth`: `export-uploader-token.py` traduce `token.json` (google-auth: `token`) a `youtubeuploader.token.json` (Go: `access_token`). El binario acepta client `installed` o `web`; con el cache armado no corre su propio OAuth. Si hiciera login él, pediría tres scopes, así que nunca lo dejamos hacerlo.
- Preferir tokens con scope solo `youtube.upload` para la ruta programada; el exportador avisa si el token trae scopes más amplios.
- La cola traduce `Progress: … (42%) …` del binario Go a `progreso: 42%` en stderr, el mismo protocolo de `upload.py`; la barra de la TUI es compartida. Al terminar emite `progreso: 100%`.
- El token exportado queda `0600`; el compose corre con `${UID:-1000}:${GID:-1000}` (non-root) para poder leerlo. `doctor` prueba la lectura desde dentro del contenedor.
- Pruebas y smoke local con stubs; **nunca** correr subidas reales ni `channel:auth` desde un agente. Esas verificaciones las hacen el humano.

## Comandos

```bash
readlink channel/videos && ls channel/videos/   # disco montado y accesible
python3 channel/brand/generate.py                # regenerar brand
file channel/brand/profile/profile-800.png channel/brand/banner/banner-2560x1440.png channel/brand/thumbnails/thumb-*.png
du -sh channel/brand/                            # debe ser ≤15MB
git status --porcelain                           # nunca debe listar video ni .secrets/
mise run channel:auth                            # login OAuth (una vez, abre browser)
mise run channel:token:export                    # traduce el token para el binario Go
mise run channel:pick                            # TUI: subir de exports/ o gestionar canal
mise run channel:pick queue                      # TUI: ver la cola de programados
mise run channel:queue list --json               # estado de la cola (JSON)
mise run channel:queue status                    # resumen + listos para subir
mise run channel:queue tick                      # sube pendientes ahora (llamada del humano)
mise run channel:queue doctor                    # revisa binario/secretos/base/videos
mise run channel:scheduler:start|stop|logs       # imagen / limpieza / registros
bash channel/scripts/install-uploader.sh         # binario fijado y verificado
cd channel && pdm run python scripts/test_queue.py  # pruebas locales (stubs)
```

## Capítulos desde Resolve

- En Resolve: marca los momentos en el timeline y exporta con `Timeline > Export > Timeline Markers to EDL` (`.edl`) o `File > Export > Edit Index` como `.csv`. En el `.csv` el título va en `Notes` (`Name` suele venir vacía); ambos traen timecodes con frames que se truncan a segundo.
- En la TUI (`mise run channel:pick → Generar metadata → 2) Capítulos`): `Desde export de Resolve (.edl/.csv)` (primera opción, fuente prioritaria; pide el path y lo manda como `--chapters`), `Desde archivo .txt`, `Sin capítulos`. Un solo Select activo; validaciones YT intactas. La vía `Automáticos del video` está pausada (costosa e imprecisa): si se intenta por CLI, `prefill.py` devuelve error accionable que dirige al `.csv`.
- Directo: `python3 channel/scripts/resolve_markers.py markers.csv --title "Mi video"` imprime `HH:MM:SS Título` (hora siempre 2 dígitos, offset auto si todo ≥1h, `00:00:00` = título, avisos `<3` / `<10s` a stderr). `prefill.py --chapters` usa ese conversor para `.edl`/`.csv`; `.txt` intacto. Lo aprendido de auto vive en `docs/spikes/capitulos-auto-2026-12.md` para retomarlo con mejor tecnología.
