# www — Guía Minecraft (Astro SSR)

Sitio en español que explica cómo descargar Minecraft, cómo conectarse a
nuestros servidores y cómo pedir whitelist. La fuente visual de verdad es la
maqueta de referencia (no editar):

- `Visually-Stunning-Fully-Responsive-Spanish-language-Minecraft/index.html`
- `Visually-Stunning-Fully-Responsive-Spanish-language-Minecraft/admin.html`
- `Visually-Stunning-Fully-Responsive-Spanish-language-Minecraft/styles.css`
- `Visually-Stunning-Fully-Responsive-Spanish-language-Minecraft/DESIGN-HANDOFF.md`

## Mapa referencia → Astro (paridad screen-file-first)

| Referencia | Dueño Astro | Estado |
|---|---|---|
| `index.html` cabecera/nav (`.cabecera`) | `src/components/Header.astro` | pendiente (2.1) |
| `index.html` héroe `#empezar` (`.heroe`) | `src/components/Hero.astro` | pendiente (2.1) |
| `index.html` servidores `#servidores` | `src/components/ServerGrid.astro` (lista plana agrupada por `backend`: un `h3` por mundo + su gráfica de actividad con los números adentro/capacidad, filas Java/Bedrock con **IP y Puerto por separado**, cada uno con su chip etiquetado y su botón de icono propio, más el punto de estado al final; sin pestañas ni descripciones por mundo — desvío documentado de la paridad) | hecho (5.6) |
| `index.html` discord `#discord` (`.discord-marco`) | `src/components/Discord.astro` | pendiente (2.1) |
| `index.html` tutorial `#paso1` (pasos 0–3, `.pasos`) | `src/components/Tutorial.astro` | pendiente (2.1) |
| `index.html` normas `#normas` + FAQ `details` | `src/components/RulesFaq.astro` (anidado en `Tutorial.astro`, misma sección `#paso1`) | pendiente (2.1) |
| `index.html` whitelist `#whitelist` (`.tarjeta-form` + `.confirmacion`) | `src/components/WhitelistForm.astro` + `src/pages/api/whitelist.ts` (POST) | pendiente (2.1/3.2) |
| `index.html` pie (`.pie`) | `src/components/Footer.astro` | pendiente (2.1) |
| `index.html` → página | `src/pages/index.astro` (compone todo lo anterior) | pendiente (2.1) |
| (fuera de referencia: canal YouTube) | `src/lib/videos.ts` (catálogo) + `src/components/VideoYoutube.astro` (fachada youtube-nocookie) + `src/components/VideosTeaser.astro` (`#videos` en portada) + `src/pages/videos.astro` (lista scrolleable) | hecho (add-videos-seccion) |
| `admin.html` tabla `#tabla` + pills/acciones | `src/pages/admin/` (layout propio + tabla + acciones) | pendiente (4.1/4.2) |
| `styles.css` `:root` + base | `src/styles/tokens.css` + `src/styles/global.css` | hecho (1.2) |
| `styles.css` por sección | estilos por componente (mismo dueño que el markup) | pendiente (2.1/4.1) |

Toda sección de la referencia tiene dueño: cabecera, héroe, servidores,
discord, tutorial (pasos 0–3), normas, FAQ, formulario whitelist, pie y tabla
admin. Ninguna sección queda sin componente o ruta asignada.

## Desarrollo

```sh
npm install
npm run dev      # http://localhost:4321
```

### Pruebas

```sh
npm test          # unitarias (node:test): lógica de BD y applier
npm run test:ui   # UI en Chromium real: Lightbox + reproductor de vídeo
```

`npm run test:ui` encadena dos suites que compilan el sitio, levantan
`astro preview` y lo cierra al terminar (cada una puede correr suelta con
`npm run test:ui:lightbox` y `npm run test:ui:video`):

- `test/lightbox.test.mjs` — foco, teclado, scroll bloqueado, cierre por
  clic fuera y copy adaptado al dispositivo.
- `test/video.test.mjs` — mejora progresiva del reproductor: `controls`
  retirado con JS y conservado sin JS, un botón a todo el fotograma por
  vídeo, clic real que alterna reproducción y nombre accesible, vuelta al
  badge al terminar, ninguna duración en el control ni en los pies, y el
  token de radio aplicado a vídeo, tarjeta y botón.
- `test/video-youtube.test.mjs` — embeds de YouTube (`/videos` y teaser):
  fachadas con UTM, clic real que inyecta el iframe nocookie y regresión
  del cuadrito (el iframe llena el marco 16/9 ±2px, nunca 300×150).

Regla de embeds: todo estilo de nodos que crea JS (botones e iframes
inyectados) vive en `src/styles/embeds.css` global, nunca en un `<style>`
con alcance de Astro — Astro no propaga `data-astro-cid` a esos nodos y la
regla con alcance jamás les aplica (ese fue el bug del cuadrito).

Ambas usan las fixtures compartidas `test/fixtures.mjs` (Chromium + CDP, sin
dependencias de npm). Necesitan `chromium` en el PATH
(`CHROME_NODE=/ruta/al/navegador` para otro); `UI_SKIP_BUILD=1` salta la
compilación cuando se encadenan.

Target dirigidle con `E2E_BASE_URL` (vacía = local):

```sh
npm run test:ui        # local: compila, levanta preview, navega ahí
npm run test:ui:prod   # prod: sin build ni preview, Chromium va directo a
                       # ${E2E_BASE_URL:-https://mc.chrislabs.net}
```

Regla prod = solo lectura: en modo prod las suites que escriben se saltan
solas (salvo auto-limpieza); las de solo lectura corren igual que en local.

### Capturas del tutorial (Foto 1A y Foto 1E)

Las dos PNG web del tutorial se regeneran con un solo comando:

```sh
npm run capturas   # desde www/ — necesita red
```

- Usa el Chromium del sistema (`CHROME_NODE=/ruta/a/chromium` para otro) y
  no necesita servidor local: solo abre las dos páginas externas.
- Salida fija: viewport 1920×1080, locale `es-ES`, en `public/capturas/`. Las
  PNG versionadas son la fuente de verdad: el sitio nunca las descarga, así
  que un rediseño de minecraft.net o de adoptium no rompe nada (solo pide un
  re-muestreo).
- **Captura 2 (Paso 2) no es una imagen**: ahí se monta el formulario real
  con `src/components/WhitelistFormCard.astro` (`prefijo="paso2-"`), el mismo
  que usa la sección `#whitelist`, así que se puede rellenar y enviar desde
  el propio tutorial.
- Los huecos del launcher y del juego (**Foto 1B, 1C, 1D y 3A–3D**) no se
  generan aquí: solo existen dentro del cliente de Minecraft y se mantienen
  como caja de placeholder hasta que alguien pase una captura real.

Variables en `.env` (ver `.env.example` en la raíz del repo):

- `SERVERS_JSON` — lista de servidores `[{name, host, port, version, description}]`.
- `ADMIN_USER` / `ADMIN_PASSWORD_HASH` — auth del panel `admin/`.
- `DB_PATH` — ruta SQLite (defecto `/data/whitelist.db`).
- `PUBLIC_ONLY=1` — solo en el servicio `www`: `/admin*` responde 404
  (el panel vive en el servicio `admin`, puerto interno).
- `APPLIER_URL` / `APPLIER_TOKEN` — solo en `admin`: puente RCON
  (`http://applier:18080` en compose) para el botón Aprobar.
- `UMAMI_HOST_URL` / `UMAMI_WEBSITE_ID` — analítica Umami (solo páginas
  públicas vía `Base.astro`; `/admin/` nunca lleva tracking). Forma canónica
  sin barra final (p. ej. `https://da.chrislabs.net`); el código añade
  `/script.js` (pageviews) y `/recorder.js` (replay de sesión) del mismo
  host, ambos con el mismo website ID y sin variable propia para el
  recorder. Normaliza una posible barra final. Website ID = UUID del
  sitio en el panel de Umami. Sin ambas vars → ningún tag (dev local sin
  tracking por defecto). En labserv001 van en el env del compose. El
  replay de sesión queda documentado en `/privacy-policy`.
- `DISCORD_INVITE_URL` — invitación de Discord a la que redirige el atajo
  `/discord` (la portada enlaza a `/discord`). Vacía → `/discord`
  responde 503 en español.
- `TWITCH_CHANNEL` — canal de Twitch del directo (runtime, como
  `SERVERS_JSON`; el compose lo pasa al contenedor `www`). Vacío o
  inválido → sin sección de directo en el landing y `/directo` muestra
  el estado offline en español (página 200, sin iframes). Con canal →
  sección con botón en el landing y `/directo` con reproductor + chat.
  Sin fechas quemadas: la página nunca promete día ni hora, solo
  en vivo / fuera de línea.
- `STRIPE_DONATE_URL` / `DONACIONES_META` / `DONACIONES_MES` —
  botón de donar vía Stripe (ver «Donaciones vía Stripe» abajo).
  Sin `STRIPE_DONATE_URL` → sin botón y la página sigue 200.

### Eventos de analítica (qué se mide)

Encima de los pageviews, el sitio emite eventos de uso con el mismo
tracker (taxonomía congelada en
`openspec/changes/add-umami-events-tracking/design.md`):

- **Modelo:** `UMAMI_HOST_URL` canónico (sin barra final) deriva
  `/script.js` (pageviews + clics `data-umami-event`) y `/recorder.js`
  (replay). Sin ambas vars → ningún tag y todo `track()` es no-op
  (los clics no se frenan, la navegación no se retrasa).
- **Declarativo:** `data-umami-event="<area>-<accion>"` en enlaces y
  botones (lo registra el propio `script.js`); `data-umami-event-*`
  añade props (`destino`, `edicion`, `result`, `mes`, `pagina`…).
- **JS (con guardia):** `window.umamiTrack()` en `Base.astro` para
  vistas (`data-umami-view`), videos, YouTube, lightbox, copiar,
  `<details>`, funnel de whitelist y estados de `/directo`; si el
  tracker está bloqueado no lanza nada.
- **Funnel whitelist:** `whitelist-view` (render, `instancia=principal|paso2`)
  → `whitelist-submit` (click) → `whitelist-success` (JS al cargar
  `/#confirmacion`) o `whitelist-error-view` (`campo=<lista>` desde
  `?error=`, pintado por `index.astro` vía PRG 303).
- **Errores:** `error-404-view` (`path` = pathname, sin query/hash) +
  `error-404-exit` (`destino`); `discord-503-view` (`reason=sin-invite|invalido`).
- **Exclusiones (estructurales, sin tracker):** `/admin/*`, `/api/*`,
  `/overlay/chat` (OBS, token en query), y el 302 de `/discord`.
- **Regla sin-PII:** ningún payload lleva nick, contacto, dirección
  `host:puerto`, contraseñas, tokens ni datos de pago (copiar registra
  solo edición/backend/resultado; el replay enmascara inputs con
  `maskAllInputs:true` a nivel `moderate`).
- **Heatmaps/replays:** los alimenta el mismo tracker, sin código extra;
  instancia `da.chrislabs.net` verificada 2026-12-11 (`/recorder.js` 200,
  `GET /api/websites/<id>/recorder` 200, replay activo).

### Assets de marca: fuentes

`public/fonts/` sirve tres archivos, uno por cara real:

- `inter-latin.woff2`: **fuente variable**, eje `wght 100–900`. Un solo
  `@font-face` en `src/styles/tokens.css` con `font-weight: 100 900` cubre los
  pesos que usan las hojas (400, 600, 700 y 800). El nombre del archivo no
  lleva peso a propósito: antes había `inter-400`, `inter-600`, `inter-700` e
  `inter-800` que eran **cuatro copias byte-idénticas del mismo variable**,
  declaradas como cuatro caras estáticas. Eso descargaba 195 KiB de una fuente
  de 48 KiB y cada cara que llegaba tarde volvía a mover el layout (CLS de la
  portada en desktop). Ver change `optimize-www-font-loading` y el spec
  `www-asset-delivery`.
- `silkscreen-400-latin.woff2` y `silkscreen-700-latin.woff2`: pixel art
  estática, dos archivos distintos y necesarios (400 para `.atajos` y
  `.guia-numero`, 700 para `h1`/`h2`).

Para agregar un peso no hace falta tocar `public/fonts/`: se declara el
`font-weight` en el CSS y la cara variable lo resuelve. Antes de subir
cualquier fuente nueva, comprobar que no duplica una existente:

```sh
md5sum public/fonts/*.woff2 | sort          # sin dos md5 iguales
du -cb public/fonts/*.woff2                 # presupuesto: <= 80 KiB
```

El chequeo vive automatizado en `test/assets.test.mjs` (corre con `npm test`),
así que la duplicación no puede volver en silencio.

El logo de marca se regenera con un solo comando, mismo estilo que las capturas:

```sh
magick public/logo.png -filter point -resize 64x64 public/logo.png
```

- El original versionado es 480×432; `-resize 64x64` conserva la proporción y
  deja **64×58**, que es 2× el hueco de 32×32 donde se muestra (`.marca-logo`
  en `Header.astro`, `admin/index.astro` y `admin/chat.astro`). 14,247 B →
  1,154 B.
- `-filter point` no es opcional: el filtro por defecto suaviza y destruye el
  pixel art que `image-rendering: pixelated` intenta conservar.
- Si se vuelve a correr sobre el archivo ya reducido, da el mismo 64×58 y el
  mismo peso, con **cero píxeles de diferencia**; el md5 cambia porque el PNG
  se re-encodifica, no porque la imagen cambie. Para partir del grande otra
  vez, sacarlo del historial: `git show HEAD:www/public/logo.png >
  /tmp/logo-grande.png`.
- Comprueba el presupuesto: `identify public/logo.png` debe dar 64 de ancho y
  `stat -c%s` por debajo de 6 KiB.

## Donaciones vía Stripe

Guía completa de configuración de la cuenta y el link, paso a paso:
`../docs/STRIPE_SETUP.md` (crear cuenta, activar OXXO/SPEI, crear el
Payment Link en Test y Live, payouts a tu CLABE).

El botón de donar no cobra en el sitio: redirige al checkout de Stripe
(Payment Link, `target="_blank" rel="noopener"`, funciona sin JS). Cero
datos bancarios en la web; la CLABE del server nunca se publica (solo se
pasa por Discord por mensaje privado a quien pida SPEI/OXXO directo).

### De dónde sale cada variable

1. Crea cuenta en [Stripe](https://dashboard.stripe.com) (o entra a la
   que ya tengas) y completa activación: datos del negocio + **cuenta
   bancaria de payouts** (tu CLABE, para recibir en MXN).
2. En el Dashboard ve a **Payment Links** (Pagos → Enlaces de pago) →
   **Create payment link** → agrega un producto (p. ej. `Apoyo server`)
   con 1–3 precios fijos (p. ej. $50 / $100 / $200) → **Create link**.
3. Copia la URL generada (`https://buy.stripe.com/...`) → esa es
   `STRIPE_DONATE_URL`. Solo esta URL pública va al sitio; las llaves
   secretas (`sk_live_...`, `whsec_...`) **nunca** se usan aquí.
4. `DONACIONES_META` — meta mensual en MXN (default `200` = 4 apoyos
   de $50; ~$181 netos tras comisión, cubren ~$103 de luz medidos +
   internet + el tiempo del admin).
   `DONACIONES_MES` — `YYYY-MM` (vacío = mes en curso). Solo etiquetan
   lo que se muestra junto al botón; no calculan recaudado.
5. Opcional: en **Settings → Payment methods** activa tarjeta, OXXO y
   transferencia/SPEI para México. OXXO genera ficha de 5 días y se
   confirma al siguiente día hábil; esos pagos se verifican en el
   Dashboard (no suman solos a nada: en este cambio la barra no existe
   todavía, la fuente de verdad es el Dashboard).

### Cómo agregarlas

- **Local:** en `www/.env` (copia de `.env.example`):
  `STRIPE_DONATE_URL=https://buy.stripe.com/...`,
  `DONACIONES_META=200`, `DONACIONES_MES=` (vacío = mes en curso).
- **labserv001:** mismas 3 en el entorno que lee el compose
  (`STRIPE_DONATE_URL`, `DONACIONES_META`, `DONACIONES_MES` van con
  `${VAR:-}` al servicio `www`) y redeploy solo de `www`
  (`mise run www:deploy` o `docker compose up -d www`).
- **Verificar:** con URL → el Hero muestra `Apoyar el server` y hay
  sección `#donar` con el botón; sin URL (o con URL no-Stripe) → sin
  botón ni sección y la página sigue 200.
- **Rollback:** vaciar `STRIPE_DONATE_URL` + redeploy.
- **Rotar link:** genera uno nuevo en el Dashboard, actualiza la var,
  redeploy; el link viejo se desactiva en el Dashboard.

## Chat del directo y curación

- Ingesta: con `TWITCH_CHANNEL` configurado, cada proceso (`www` y
  `admin`) abre una conexión IRC anónima de solo lectura y guarda cada
  mensaje en la tabla `chat_messages` (`sender, text, status, created_at`,
  índice por fecha) como `pending`. Sin canal no se abre ninguna conexión;
  si Twitch corta, reintenta con backoff. No se envía nada al chat.
- Estados: `pending` (recién llegado, invisible) → `approved` (sale en la
  página y el overlay) / `featured` (igual + destaque) / `hidden` (no se
  muestra en ningún lado). Cualquier estado puede pasar a otro desde el
  panel; la misma decisión dos veces no cambia nada.
- Panel: `/admin/chat` (mismo Basic Auth que la whitelist; en el servicio
  público `www` responde 404 por `PUBLIC_ONLY=1`). Tablas de pendientes,
  visibles y ocultos con botones Aprobar / Destacar / Ocultar / Recuperar.
- Feed público: `/directo` muestra la sección «Destacados por moderación»
  solo con `approved|featured` en orden cronológico (escapados); sin
  curados muestra el estado vacío en español. `pending|hidden` nunca
  salen del servidor.

## Overlay del chat para OBS

- URL de browser source: `https://<HOST>/overlay/chat?token=<OVERLAY_TOKEN>`
  (tal cual, con el token en la query; verificado en navegador limpio).
  Sin `OVERLAY_TOKEN`, con token ausente o con token erróneo todo
  responde 404 sin pistas. Solo muestra `approved|featured`, fondo
  transparente, se actualiza solo cada ~4 s sin recargar y recorta a los
  últimos 30 en pantalla (no quema texto en el stream).
- Rotación: genera uno nuevo (`openssl rand -hex 32`), actualízalo en el
  env del compose (`www` y redeploy) y en la fuente del navegador de OBS.
  El contenido expuesto ya es público (los destacados de la página), el
  token solo evita scraping trivial — aun así no lo pegues en el chat.

## Despliegue (3 servicios + túnel Cloudflare)

Servicios e imágenes (`WWW_REGISTRY` por defecto `registry:5000`,
`WWW_TAG` por defecto `latest`, ver `.env.example` en la raíz):

| Servicio | Imagen | labserv001 | Notas |
|---|---|---|---|
| `www` | `registry:5000/mc-www` | sin puertos host (`expose: 4321` en red `mcweb`) | `PUBLIC_ONLY=1`, `UMAMI_*`; ingress por Caddy (ver abajo) |
| `caddy` | `caddy:2-alpine` | sin puertos host (el túnel apunta a `http://caddy:80`) | único ingress: `/` → `www:4321`, `/mapa/*` → BlueMap del host MC (`host.docker.internal:8100`, `Caddyfile` versionado) |
| `admin` | `registry:5000/mc-admin` | `127.0.0.1:8081:4321` (interno) | Basic Auth, `APPLIER_URL=http://applier:18080` |
| `applier` | `registry:5000/mc-applier` | sin publicar | `RCON_HOST=host.docker.internal`, `rcon.env` montado `:ro` |
| `cloudflare` | `cloudflare/cloudflared:2026.10.7` | efímero (`run --rm`) | provisioning: `login` / `create` / `route dns`; bind `./.cloudflare:/home/nonroot/.cloudflared` |
| `www_cloudflare` | `cloudflare/cloudflared:2026.10.7` | persistente (`tunnel run ${WWW_TUNNEL:-mc_www}`, red `mcweb`) | ingress `mc.chrislabs.net -> http://caddy:80`; mismo bind que `cloudflare` |
| `snapshot-svc` | `registry:5000/mc-snapshot` | bajo demanda (`run --rm`, red `mcweb`, sin puertos) | lee el MC por bind ro, captura contra Caddy, guarda en volumen `mapa-archivo` |

```sh
mise run www:build             # docker compose build (3 imágenes, sin secretos horneados)
mise run www:push               # docker push x3 (requiere docker login registry:5000)
mise run www:config             # renderiza el stack (ambos compose) sin arrancar nada
mise run www:tunnel-provision   # crea el túnel + DNS + config.yml en labserv001 vía SSH
mise run www:deploy             # sync compose a labserv001, env-check, pull + up -d www www_cloudflare
```

Target en labserv001: `~/services/net.chrislabs/mc/www` (espejo del
probado `~/services/net.chrislabs/www`), con `SERVERS_JSON`,
`ADMIN_USER`, `ADMIN_PASSWORD_HASH` y `APPLIER_TOKEN` en el `.env` del
target (0600, host-only) más opcionales `UMAMI_*`, `DISCORD_*`,
`STRIPE_*`. El volumen `whitelist-data` (`/data`) sobrevive a restarts y
redeploys. El deploy falla antes del pull nombrando la variable ausente
(`www/scripts/check-www-env.sh`).
El registry es plain-HTTP: el daemon de docker (build + labserv001)
necesita `insecure-registries: ["registry:5000"]` y `docker login
registry:5000` antes del primer push/pull; en labserv001 `registry`
resuelve vía `/etc/hosts` a labserv002 (`192.168.100.67`).

### Túnel Cloudflare (`mc_www` → `mc.chrislabs.net`)

El servicio `cloudflare` es efímero (sin `command` ni `restart`); el
persistente es `www_cloudflare`. Ambos comparten el mismo bind
`./.cloudflare:/home/nonroot/.cloudflared` (host-only, gitignored,
nunca en la imagen). La imagen `2026.10.7` corre como uid 65532 sin
`HOME`: el servicio `cloudflare` fija
`TUNNEL_ORIGIN_CERT=/home/nonroot/.cloudflared/cert.pem`, y el
provisionamiento deja el bind en `65532:65532` (dir `0700`, ficheros
`0600`; inspección host con `sudo`, p. ej.
`sudo cat ~/services/net.chrislabs/mc/www/.cloudflare/config.yml`).
`WWW_TUNNEL` por defecto `mc_www`, `WWW_HOSTNAME` por defecto
`mc.chrislabs.net`. Nota operativa (2026-12-01): el túnel vivo se llama
`net_chrislabs_net` (`a610261d-96d8-4dd6-b167-62cf29e68682`) — el nombre es
cosmético, el sidecar usa el UUID del `config.yml`. Si `route dns` reclama
`record with that host already exists` (restos de un A/AAAA previo),
reintentar con `--overwrite-dns` antes de `route dns`.

Vía canónica (desde este repo, efectos en labserv001 por SSH):

```sh
mise run www:tunnel-provision -- --dry-run   # muestra cada paso remoto sin tocar nada
mise run www:tunnel-provision                # reusa cert.pem del sitio hermano, create mc_www (o reuso), route dns, config.yml
```

Equivalente manual (en labserv001, dentro del target; el bind debe ser
del uid 65532 antes de crear, y el servicio ya fija `HOME` + `TUNNEL_ORIGIN_CERT`):

```sh
cd ~/services/net.chrislabs/mc/www
sudo chown -R 65532:65532 .cloudflare && sudo chmod 700 .cloudflare
docker compose -f docker-compose.yml -f docker-compose.labserv001.yml run --rm cloudflare tunnel create mc_www
docker compose -f docker-compose.yml -f docker-compose.labserv001.yml run --rm cloudflare tunnel route dns mc_www 'mc.chrislabs.net'
```

Asegurar `~/services/net.chrislabs/mc/www/.cloudflare/config.yml`:

```yaml
tunnel: <ID del tunnel mc_www>
credentials-file: /home/nonroot/.cloudflared/<ID>.json
ingress:
  - hostname: mc.chrislabs.net
    service: http://caddy:80
  - service: http_status:404
```

(`http://caddy:80` desde add-bluemap-mapa: Caddy es el único ingress y
reparte `/` → www y `/mapa/*` → BlueMap. Si `route dns` reclama
`record with that host already exists` (restos de un túnel anterior),
reintentar con `--overwrite-dns` antes de `route dns`.)

Luego `mise run www:deploy`; el edge de Cloudflare sirve
`https://mc.chrislabs.net` vía el túnel y ningún puerto host queda
publicado (tampoco para Caddy ni BlueMap: el 8100 solo lo consume Caddy
por `host-gateway`).

### Rollback del ingress (volver a www directo)

Si Caddy/BlueMap dan problemas, el sitio vuelve a servirse sin ellos:

```sh
# 1. En labserv001, re-apuntar el túnel a www (sudo: el bind es 65532:700):
sudo tee ~/services/net.chrislabs/mc/www/.cloudflare/config.yml > /dev/null <<YML
tunnel: <ID del tunnel mc_www>
credentials-file: /home/nonroot/.cloudflared/<ID>.json
ingress:
  - hostname: mc.chrislabs.net
    service: http://www:4321
  - service: http_status:404
YML
# 2. Reiniciar el sidecar para que tome la config:
cd ~/services/net.chrislabs/mc/www && docker compose -f docker-compose.yml -f docker-compose.labserv001.yml up -d --force-recreate www_cloudflare
# 3. Verificar: https://mc.chrislabs.net/ → 200 (y `/mapa/` deja de existir)
```

Comandos verificados tal cual: `tee` + `up -d --force-recreate www_cloudflare`
y `curl -s -o /dev/null -w "%{http_code}" https://mc.chrislabs.net/`.

### Mapa del survival (`/mapa/`) y archivo diario

Caddy reparte: `/` → www, `/mapa/*` → BlueMap del host Paper
(`host.docker.internal:8100`, receta oficial con `handle_path`).
BlueMap renderiza solo el overworld (`maps/world.conf`, radio ±5000,
`Supervivencia`) y su scheduler interno lo mantiene al día
(`full-update-interval: 1440` + watcher); no hay cron de render.

El archivo diario lo hace `snapshot-svc` (imagen `mc-snapshot`,
`www/snapshots/`): lee todos los homes de SimpleTP
(`homes.mv.db` vía el H2 del propio plugin, sobre una copia — nunca el
vivo), fallback a `world/players/data/*.dat` para whitelisteados sin
homes, y por cada punto captura cenital (`flat` 300) + vista
(`perspective` 150 con rotación/tilt del yaw/pitch) a
`mapa-archivo:/archivo/<fecha>/<jugador>[-<home>]-{cenital,vista}.png`.

```sh
mise run www:build             # incluye mc-snapshot
mise run www:push               # incluye mc-snapshot
mise run www:deploy             # sync compose + Caddyfile + snapshot-run.sh, pull, up
```

Cron diario (una vez, en labserv001; genera `snapshot-cron.log` en el target):

```sh
(crontab -l 2>/dev/null; echo "30 3 * * * $HOME/services/net.chrislabs/mc/www/snapshot-run.sh >> $HOME/services/net.chrislabs/mc/www/snapshot-cron.log 2>&1") | crontab -
```

Verificar un run manual (en labserv001, dentro del target):

```sh
SNAPSHOT_FECHA=$(date +%F) docker compose -f docker-compose.yml -f docker-compose.labserv001.yml run --rm snapshot-svc
docker compose -f docker-compose.yml -f docker-compose.labserv001.yml run --rm --entrypoint sh snapshot-svc -c "ls /archivo/$(date +%F)/"
```
Nether/End fuera en v1; `ffmpeg`/timelapse explícitamente fuera
(se retoma con los PNG ya archivados).

### Calentador del landing (warmer público)

El healthcheck de Docker pega a `/salud` dentro del contenedor: mantiene
tibio el origen, pero jamás atraviesa edge + túnel. Para que el primer
visitante tras el silencio no pague el camino frío, un cron en labserv001
pide la URL pública cada 5 minutos (atraviesa edge → túnel → SSR real):

```cron
*/5 * * * * curl -fsS -o /dev/null https://mc.chrislabs.net/
```

Verificado: `curl -w "HTTP %{http_code} · TTFB %{time_starttransfer}s\n"`
contra el dominio responde 200. Es best-effort (la corrección no depende
de él: el edge cachea el snapshot anónimo con `s-maxage=60`); si el cron
falla, nadie se entera salvo en el TTFB del primer visitante.

### Cache Rule del landing (edge)

El `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` que emite
el middleware (`src/middleware.ts`) no basta solo: Cloudflare sirve el HTML
como `DYNAMIC` hasta que una **Cache Rule** lo hace elegible (medido
2026-12-09: frío 6-8s sin regla). Regla (dashboard → Caching → Cache Rules,
fuera del repo):

- Si coincide: `http.host eq "mc.chrislabs.net" AND http.request.uri.path eq "/"
  AND NOT http.request.uri.query contains "error"` → Eligible for cache,
  respetar origen (`s-maxage=60` + SWR 300s).
- `?error=*` queda fuera a propósito: refleja el nick/contacto del intento y el
  middleware ya lo marca `private, no-store` (filtrar eso de un visitante a
  otro sería fuga de PII).
- Verificar: frío `curl -sSI https://mc.chrislabs.net/` → `cf-cache-status: HIT`
  (o `STALE`); con `?error=nombre` → `DYNAMIC` + `private, no-store`.
- Rollback: desactivar la regla (vuelve a `DYNAMIC`, comportamiento actual).
  Nada que redeployar: la regla vive en el dashboard, no en el repo.

## Manual de métricas (qué mirar cada semana)

Informes por defecto de Umami que sostienen cada métrica (sin exports
manuales): **Páginas** (visitas por ruta), **Referrers**, **Eventos**
(conteo por nombre + datos), **Funnel** y **Journey** (a crear en el
dashboard con los nombres de abajo), **Replays/Heatmaps** (spot-checks).

- **Tráfico:** páginas top (`/`, `/support`, `/plugins`, `/directo`,
  `/videos`, `/ayuda`, `/donar`, legales, 404 top paths), referrers y
  entrada/salida. Decisión: caída sostenida de `/` + subida de `/support`
  → la guía no resuelve (revisar FAQ); referrer nuevo con volumen →
  agradecer/compartir; salida top hacia fuera desde `/plugins` →
  el contenido retiene poco.
- **CTAs (eventos):** CTR por CTA = `hero-pedir-acceso` / `nav-*` /
  `footer-*` / `directo-ver` / `plugins-ver-guia` sobre pageviews de su
  página. Decisión: hero CTR < 5% una semana → reescribir CTA; un `nav-*`
  que nadie usa → quitar o reubicar.
- **Copiar para entrar:** `server-copiar` por `backend` y `result`
  (`copiado` vs `manual`). Decisión: `manual` alto en una edición →
  el botón falla en ese navegador (revisar); copiar alto pero
  `whitelist-view` bajo → llegan jugadores ya aprobados (ok) o la guía
  no convierte (revisar paso 2).
- **Demanda de ayuda:** `support-faq-expand` / `faq-expand` por
  `pregunta`. Decisión: una pregunta en el top 3 dos semanas → subirla
  a la guía principal o al paso correspondiente.
- **Videos:** `video-play` por `video` + `video-youtube-play/open/close`.
  Decisión: `demo-arbol` con play pero sin `video-youtube-open` → el
  diálogo no se descubre (hacer el botón más explícito).
- **Funnel whitelist:** `whitelist-view` → `whitelist-submit` →
  `whitelist-success` (crear Funnel en el dashboard). Decisión:
  view alto + submit bajo → fricción en el formulario (acortar,
  aclarar contacto); submit alto + success bajo → errores de validación
  (mirar `whitelist-error-view` por `campo`: `contacto` alto → aclarar
  la ayuda del campo; `firma/llave` alto → la página expira, revisar TTL).
- **Funnel guía:** `tutorial-download-minecraft` → `whitelist-view`
  (Journey). Decisión: descargas altas sin whitelist → el paso 2 no se
  ve (revisar anclas) o el visitante solo curiosea (ok si vuelve).
- **Funnel 404:** `error-404-view` por `path` → `error-404-exit` por
  `destino` (Journey). Decisión: un `path` con >10 vistas/semana →
  crear redirect o alias; exit top = `inicio` → el 404 cumple; sin exits
  → endurecer las salidas.
- **Replays/heatmaps (spot-check semanal):** 2–3 replays de
  `whitelist-submit` (confirmar inputs enmascarados, sin PII) + heatmap
  de `/` (clics fuera de CTAs = affordance rota). Decisión: PII visible
  en replay → escalar a `maskAllInputs` estricto antes de seguir midiendo.
- **Presupuestos de error:** `whitelist-error-view` < 20% de submits;
  `discord-503-view` = 0 (cualquier `sin-invite` → configurar
  `DISCORD_INVITE_URL` ya); 404 vistas/semana estables o a la baja.
  Decisión: superar el presupuesto dos semanas → tarea de fix con
  dueño y fecha.

## Whitelist y SQLite

- Formulario público (`POST /api/whitelist`, sección `#whitelist`):
  `nombre` (nick Minecraft, `^[A-Za-z0-9_]{3,16}$`), `contacto` (Discord /
  teléfono / correo, mín. 3 caracteres), `motivo` (opcional). Inválido →
  303 a `/?error=<campos>#whitelist` (PRG: el GET lo pinta con el pipeline
  normal y dispara `whitelist-error-view`); válido → 303 a
  `/#confirmacion` (dispara `whitelist-success`) y una fila `pending`.
- Tabla `requests`: `nick`, `contacto`, `motivo`, `nombres`, `email`,
  `phone`, `region`, `origin`, `ip` (clientAddress del socket), `status`
  (`pending`/`approved`/`rejected`), `note`, `created_at`, `updated_at`.
- `DB_PATH` (defecto `/data/whitelist.db`, modo WAL). En compose va en el
  volumen nombrado `whitelist-data` montado en `/data`: sobrevive a
  `compose restart` y a cambios de imagen. Backup: `sqlite3 /data/whitelist.db
  ".backup '/data/whitelist-$(date +%F).db'"`. Contiene PII (contacto, IP):
  volumen con permisos `0700`, no publicar el fichero.
## Panel admin (`/admin/`)

- URL: `http://<host>:<puerto>/admin/` (puerto interno, no publicarlo; solo
  el sitio público va expuesto). Auth: Basic con `ADMIN_USER` y
  `ADMIN_PASSWORD_HASH` (sha256 en hex de la contraseña, sin salt):
  `printf '%s' 'tu-contraseña' | sha256sum`. Sin estas dos variables todo
  `/admin/*` y `/api/admin/*` devuelven 401 (fail closed).
- Flujo verificado paso a paso:
  1. Abrir `/admin/` con las credenciales → tabla `Solicitudes pendientes`
     (nick, contacto, motivo, región/IP enmascarada `84.121.__.__`).
  2. Verificar identidad comparando nick + contacto con la vida real;
     ante la duda, preguntar en Discord antes de aprobar.
  3. Marcar mundos + nota opcional y pulsar **Aprobar** o **Rechazar**
     (`POST /api/admin/decide` → 303 a `/admin/`; doble decisión no cambia nada).
  4. Al aprobar, el admin llama al **applier** del host (`POST /apply` con
     `{instance, player, bedrock}`; instancia por `backend`, variante por
     `edition`). La fila muestra `Aplicado`, `Servidor caído` o `Error` con
     botón **Reintentar** (`POST /api/admin/retry`) + el comando manual
     equivalente por si hay que hacerlo a mano. La aprobación nunca se
     revierte por un fallo del apply.
  5. Pasar mundo e IP por mensaje privado en Discord.
     Nunca publicar IPs en la página.

### Estados del apply y dónde mirar

| Estado (píldora) | Significa | Dónde mirar |
|---|---|---|
| `Aplicado` | El juego confirmó `whitelist add` / `fwhitelist add`. | Columna Nota (`Aplicado` + fecha). |
| `Servidor caído` | RCON inalcanzable (instancia parada) | Arrancar (`mise run start`) y **Reintentar**; log applier `instance-down`. |
| `Error` | Falló antes o durante el apply; la nota dice el motivo. | Columna Nota (`Backend sin instancia`, `Nombre inválido`, `sin APPLIER_TOKEN`, `token rechazado`, `applier inalcanzable`, `ONLINE_MODE=off: falta fix…`) + comando manual/Intentado + log www `[admin] action=decide outcome=apply-error…` + log applier `applier: error … detail=…`. |
| `Pendiente` (en Aplicado) | Aprobada pero el apply aún no corre o quedó a medias. | **Reintentar**; re-resuelve los mundos con el mapa vigente. |

Notas: el doble clic en **Aprobar** (o misma acción en chat) es idempotente — el segundo POST redirige sin mutar ni mostrar error. `Backend sin instancia` = el `backend` de `SERVERS_JSON` no está en el mapa (`principal`/`creativo`); tras corregirlo, **Reintentar** recupera sin reabrir. Con `ONLINE_MODE=off`, los approve Java reportan `Error` nombrando el fix (`whitelist.sh add` en el host) en vez de un falso aplicado. Los logs nunca llevan tokens ni contraseñas.

## Applier en labserv001 (`server/scripts/applier.py`)

- Qué es: HTTP mínimo en `127.0.0.1:18080` (solo loopback) que ejecuta
  comandos de consola vía **RCON** (cliente puro stdlib, sin tmux ni SSH).
- Configurar RCON (una vez por instancia, requiere restart de Paper):
  `mise run rcon:config` (survival) y `mise run creative:rcon-config`
  (usa `RCON_PASSWORD*` de `.env`, verifica formato, deja backup de
  `server.properties` y guarda las claves en
  `$REMOTE_DIR/.applier/rcon.env` 0600). Puertos en
  `server/scripts/rcon.map` (25575/25576).
- Arranque: `mise run applier:start` (sesión tmux `applier`, log en
  `$REMOTE_DIR/.applier/applier.log`). Parar/reiniciar/estado:
  `mise run applier:{stop|restart|status}`; smoke completo:
  `mise run applier:smoke`.
- Seguridad: RCON solo escucha en loopback para el applier; denegar los
  puertos RCON remotos en el firewall (no exponer 25575/25576).
  Token con `openssl rand -hex 32` como antes; rotación igual.
- Arranque: `mise run applier:start` (sesión tmux `applier`, bind
  `127.0.0.1:18080`, log en `$REMOTE_DIR/.applier/applier.log`).
  Alternativa: unidad systemd con `EnvironmentFile` apuntando al token.
  Estado + smoke test: `mise run applier:status`.
- Token: generar con `openssl rand -hex 32` (64 hex) y guardarlo en
  `$REMOTE_DIR/.applier/token` (`0600`, verificado); mismo valor en
  `APPLIER_TOKEN` del compose admin (o de `www/.env` en local).
  Rotación: regen → actualizar ambos lados → `mise run applier:restart` →
  `mise run applier:status`. Desarrollo local: `mise run applier:tunnel`
  (forward `127.0.0.1:18882` → applier) + `APPLIER_URL=http://127.0.0.1:18882`
  en `www/.env`.
- Runbook: `Servidor caído` → arrancar la instancia (`mise run start` /
  `mise run creative:start`) y **Reintentar**; `Error` → mirar el log del
  applier (`tmux attach -t applier`, sin secretos en logs) y usar el comando
  manual visible en la fila (la nota dice el motivo: token rechazado,
  inalcanzable, etc.); rollback → `mise run applier:stop` y el panel vuelve
  al flujo manual. Nota: `aplicado` significa "comando entregado a la
  consola"; Paper/Floodgate resuelven el perfil contra Mojang/Xbox, así
  que un nick o gamertag inexistente falla ahí (ver con `whitelist list`
  ante la duda).
- Seguridad: `security.checkOrigin: false` en `astro.config.mjs` porque el
  host público es dinámico (túnel playit.gg/Portwarp) y no hay allowlist
  estable; el formulario público no tiene sesión y el admin solo lo usan
  moderadores tras Basic Auth. Si se sirve tras dominio fijo + proxy,
  reactivar `checkOrigin` + `allowedDomains`.

## Servidores

- `SERVERS_JSON` (array `[{name, host?, port?, edition?, backend?,
  version?, description?, pieIzq?, pieDer?}]`, `edition`: `java` (defecto)
  o `bedrock`; puerto por defecto 25565/19132). La fila del listado
  muestra **IP y puerto por separado** (cambio
  `split-address-copy-graph-width`), los dos siempre explícitos para
  copiar-pegar sin fallos: el `host` crudo y el número de puerto, nunca
  el string combinado `host:puerto` pegado. Ese combinado sigue existiendo
  como dato (`direccion` en `loadServidores()`) para `/bonito`, que lo
  muestra tal cual; `ServerGrid` solo usa `host`/`port`.
  `backend` agrupa Java + Bedrock del mismo servidor: un encabezado por mundo
  con sus filas de transporte a la vista (sin pestañas, cambio
  `flatten-server-address-rows`) y el conteo compartido. Se parsea por request; inválido o ausente →
  estado vacío en español, la página sigue 200.
- Estado en vivo: se lee de la última muestra registrada por el sondeo de
  presencia (ver "Tráfico de los mundos"), **no** de un ping dentro del request:
  abrir la página ya no espera al sondeo (antes 2.69s en frío). Cada fila lleva
  un punto de color (verde en línea, ámbar sin respuesta) con el texto
  ("En línea · N/M" o "Sin respuesta · pregunta en Discord") solo para
  lectores de pantalla y como `title`; los números viven en la gráfica del
  mundo. Nunca rompe la página. 0 jugadores es "En línea · 0/M",
  no "Sin respuesta": son cosas distintas. Sin escritor activado y sin muestras,
  la fila muestra el punto ámbar con su texto de siempre;
  no se hace ningún ping en el render (haría exactamente lo que este cambio
  quita). Los botones de copiar son de solo icono y hay **uno por campo**:
  el de la IP (`aria-label` "Copiar IP de …") y el del puerto (`aria-label`
  "Copiar puerto de …"), con su propio anuncio accesible (`sr-only`), sin
  cambiar el layout. Copian el valor crudo: el host sin esquema y el puerto
  como número (listo para el campo Puerto de Bedrock); sin JS se seleccionan
  a mano (`user-select:all`). El evento `server-copiar` lleva
  edición/backend + `campo` (`ip`/`puerto`), nunca valores de red.
  Bedrock con transporte NetherNet no responde al ping RakNet por diseño:
  si el puerto TCP acepta, se muestra "En línea" sin conteo.
  Mismo backend Java + Bedrock (Paper + Geyser): el conteo SLP del Java ya
  incluye a los Bedrock, así que la tarjeta Bedrock hereda el del Java de
  su mismo `backend` (o del primer Java en línea si no declara backend).
  Verificado en código: `src/lib/servidores.ts` + `src/lib/db.ts` +
  `src/lib/mcstatus.ts` + `src/lib/presencia.ts`.

## Tráfico de los mundos

El resumen de actividad se monta **una vez por mundo**, como panel de gráfica
con los números adentro/capacidad (`ServerGrid.astro`, variante `grafica` de
`Trafico.astro`), nunca dentro de una fila de campos: la curva describe el
patrón del mundo, el punto de cada fila describe el endpoint de esa fila.
El panel de la variante `grafica` **llena el ancho del bloque del mundo**
(tiene la misma medida que las filas de campos de abajo): `.trafico-grafica`
levanta el tope con `max-width:none`. Las variantes `completa`/`compacto`
conservan su `max-width` de 52ch en `.trafico`
(`src/styles/trafico.css`), porque se pensaron para laterales
angostos.

Un solo escritor sondea cada mundo en segundo plano y guarda **solo conteos**
(cambio `add-presence-traffic-indicator`): nunca nicks, UUIDs ni pieles, y ningún
recurso de terceros de avatares. Con `PRESENCIA_WRITER` vacío no pasa nada
visible: la sección se comporta como si no existiera.

- Sondeo: Java SLP / Bedrock RakNet por **backend**, no por tarjeta (Java y
  Bedrock del mismo `backend` son un mismo mundo; sondear los dos contaría cada
  jugador dos veces). Intervalo `PRESENCIA_INTERVALO_MS` (default 60s).
  Bedrock acotado a 1.5s RakNet + 1.5s TCP (total ≤3s). El objetivo sale de
  `PRESENCIA_SONDEO` (mapa JSON `backend → host`; vacío = `host` de
  `SERVERS_JSON`): en labserv001 apunta a las URLs playit jaladas desde
  localhost (camino real del jugador), sin localhost quemado en código.
- Tablas en el mismo SQLite de la whitelist: `presencia_samples` (crudas,
  `PRESENCIA_RETENCION_MS`, default 48h), `presencia_horas` (media, pico,
  minutos con tráfico y cobertura por hora) y `presencia_tipica`
  (dia×hora). Un índice único `(unidad, ts)` hace que dos escritores no
  dupliquen el tiempo medido.
- Hueco ≠ vacío: un sondeo sin respuesta guarda `online = NULL` y baja
  `coverage`; jamas se integra como "nadie adentro". Una hora caída reporta
  cobertura baja ("sin datos"), no una curva en cero.
- Zona: `PRESENCIA_TZ` (default `America/Tijuana`). No es cosmética: en UTC el
  bucket dia×hora se desplaza horas y el patrón diría basura.
- Línea "lo usual": `PRESENCIA_BASELINE` declarada a mano (perfil 7×24, lista de
  puntos o mapa por unidad). Cada bucket dia×hora pasa a `observed` (p50/p75 de
  sus últimas muestras) cuando acumula `PRESENCIA_OCURRENCIAS_MIN` días con
  cobertura ≥ `PRESENCIA_COVERAGE_MIN`; mientras tanto manda lo declarado.
- Niveles: `PRESENCIA_NIVELES` = mínimos de concurrencia para
  tranquilo/movido/lleno (default `1,3,6`); 0 adentro es "casi vacío".
- Lectura: `GET /api/presencia` (JSON, `Cache-Control: public, max-age=intervalo`)
  alimenta el componente reutilizable `src/components/Trafico.astro` (panel de
  gráfica + números adentro/capacidad) y el punto de estado de cada fila.
  Estados: `ok` / `vacio` / `sin-respuesta` / `sin-datos` /
  `stale` / `sin-config`.
- El panel y los puntos se refrescan solos mientras la página está abierta
  (pausa con la pestaña oculta). Lo ya pintado se conserva: un solo tick
  fallido no tumba el badge a "Cargando…" ni a "Sin respuesta"; la caída
  persistente (segundo fallo seguido) sí se muestra. El texto que cambia
  **no** va en una región `aria-live`: se re-anunciaría a cada refresco.
- Verificado en código: `src/lib/presencia.ts` + `src/pages/api/presencia.ts` +
  `src/lib/presencia-client.ts` + `test/presencia.test.mjs` + `test/presencia-api.test.mjs`.
