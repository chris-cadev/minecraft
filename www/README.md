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
| `index.html` servidores `#servidores` | `src/components/ServerGrid.astro` (lista plana agrupada por `backend`: un `h3` por mundo + filas Java/Bedrock con chip copiable, botón Copiar y badge en vivo; sin pestañas — desvío documentado de la paridad) | hecho (5.6) |
| `index.html` discord `#discord` (`.discord-marco`) | `src/components/Discord.astro` | pendiente (2.1) |
| `index.html` tutorial `#paso1` (pasos 0–3, `.pasos`) | `src/components/Tutorial.astro` | pendiente (2.1) |
| `index.html` normas `#normas` + FAQ `details` | `src/components/RulesFaq.astro` (anidado en `Tutorial.astro`, misma sección `#paso1`) | pendiente (2.1) |
| `index.html` whitelist `#whitelist` (`.tarjeta-form` + `.confirmacion`) | `src/components/WhitelistForm.astro` + `src/pages/api/whitelist.ts` (POST) | pendiente (2.1/3.2) |
| `index.html` pie (`.pie`) | `src/components/Footer.astro` | pendiente (2.1) |
| `index.html` → página | `src/pages/index.astro` (compone todo lo anterior) | pendiente (2.1) |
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

Ambas usan las fixtures compartidas `test/fixtures.mjs` (Chromium + CDP, sin
dependencias de npm). Necesitan `chromium` en el PATH
(`CHROME_NODE=/ruta/al/navegador` para otro); `UI_SKIP_BUILD=1` salta la
compilación cuando se encadenan.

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
  `/script.js` y normaliza una posible barra final. Website ID = UUID del
  sitio en el panel de Umami. Sin ambas vars → sin tag (dev local sin
  tracking por defecto). En labserv001 van en el env del compose.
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
4. `DONACIONES_META` — meta mensual en MXN (default `150` = 3 apoyos
   de $50; ~$135 netos tras comisión, cubren ~$103 de luz).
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
  `DONACIONES_META=150`, `DONACIONES_MES=` (vacío = mes en curso).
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
| `www` | `registry:5000/mc-www` | sin puertos host (`expose: 4321` en red `mcweb`) | `PUBLIC_ONLY=1`, `UMAMI_*`; ingress solo por el túnel |
| `admin` | `registry:5000/mc-admin` | `127.0.0.1:8081:4321` (interno) | Basic Auth, `APPLIER_URL=http://applier:18080` |
| `applier` | `registry:5000/mc-applier` | sin publicar | `RCON_HOST=host.docker.internal`, `rcon.env` montado `:ro` |
| `cloudflare` | `cloudflare/cloudflared:2026.10.7` | efímero (`run --rm`) | provisioning: `login` / `create` / `route dns`; bind `./.cloudflare:/home/nonroot/.cloudflared` |
| `www_cloudflare` | `cloudflare/cloudflared:2026.10.7` | persistente (`tunnel run ${WWW_TUNNEL:-mc_www}`, red `mcweb`) | ingress `mc.chrislabs.net -> http://www:4321`; mismo bind que `cloudflare` |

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
    service: http://www:4321
  - service: http_status:404
```

Luego `mise run www:deploy`; el edge de Cloudflare sirve
`https://mc.chrislabs.net` vía el túnel y ningún puerto host queda
publicado para `www`.

## Whitelist y SQLite

- Formulario público (`POST /api/whitelist`, sección `#whitelist`):
  `nombre` (nick Minecraft, `^[A-Za-z0-9_]{3,16}$`), `contacto` (Discord /
  teléfono / correo, mín. 3 caracteres), `motivo` (opcional). Inválido →
  400 con errores en español y valores preservados; válido → 303 a
  `/#confirmacion` y una fila `pending`.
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
  o `bedrock`; puerto por defecto 25565/19132). El puerto se muestra
  siempre explícito (`host:puerto`) para copiar-pegar sin fallos.
  `backend` agrupa Java + Bedrock del mismo servidor: un encabezado por mundo
  con sus filas de transporte a la vista (sin pestañas, cambio
  `flatten-server-address-rows`) y el conteo compartido. Se parsea por request; inválido o ausente →
  estado vacío en español, la página sigue 200.
- Estado en vivo: se lee de la última muestra registrada por el sondeo de
  presencia (ver "Tráfico de los mundos"), **no** de un ping dentro del request:
  abrir la página ya no espera al sondeo (antes 2.69s en frío). "En línea · N/M"
  o "Sin respuesta" (nunca rompe la página). 0 jugadores es "En línea · 0/M",
  no "Sin respuesta": son cosas distintas. Sin escritor activado y sin muestras,
  la tarjeta muestra el chip "Sin respuesta · pregunta en Discord" de siempre;
  no se hace ningún ping en el render (haría exactamente lo que este cambio
  quita).
  Bedrock con transporte NetherNet no responde al ping RakNet por diseño:
  si el puerto TCP acepta, se muestra "En línea" sin conteo.
  Mismo backend Java + Bedrock (Paper + Geyser): el conteo SLP del Java ya
  incluye a los Bedrock, así que la tarjeta Bedrock hereda el del Java de
  su mismo `backend` (o del primer Java en línea si no declara backend).
  Verificado en código: `src/lib/servidores.ts` + `src/lib/db.ts` +
  `src/lib/mcstatus.ts` + `src/lib/presencia.ts`.

## Tráfico de los mundos

El resumen de actividad se monta **una vez por mundo**, en la línea de su
encabezado (`ServerGrid.astro`), nunca dentro de una fila de dirección: la
banda describe el patrón del mundo, el badge describe el endpoint de esa fila.

Un solo escritor sondea cada mundo en segundo plano y guarda **solo conteos**
(cambio `add-presence-traffic-indicator`): nunca nicks, UUIDs ni pieles, y ningún
recurso de terceros de avatares. Con `PRESENCIA_WRITER` vacío no pasa nada
visible: la sección se comporta como si no existiera.

- Sondeo: Java SLP / Bedrock RakNet por **backend**, no por tarjeta (Java y
  Bedrock del mismo `backend` son un mismo mundo; sondear los dos contaría cada
  jugador dos veces). Intervalo `PRESENCIA_INTERVALO_MS` (default 60s).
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
  alimenta el componente reutilizable `src/components/Trafico.astro` y el badge
  de la tarjeta. Estados: `ok` / `vacio` / `sin-respuesta` / `sin-datos` /
  `stale` / `sin-config`.
- El badge se refresca solo mientras la página está abierta (pausa con la
  pestaña oculta) y muestra la edad de la muestra. El texto que cambia **no** va
  en una región `aria-live`: se re-anunciaría a cada refresco.
- Verificado en código: `src/lib/presencia.ts` + `src/pages/api/presencia.ts` +
  `test/presencia.test.mjs` + `test/presencia-api.test.mjs`.
