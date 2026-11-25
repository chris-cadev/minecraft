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
| `index.html` servidores `#servidores` (`.rejilla-servidores` + `.vacio`) | `src/components/ServerGrid.astro` (datos de `SERVERS_JSON`) | pendiente (2.1/2.3) |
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

Variables en `.env` (ver `.env.example` en la raíz del repo):

- `SERVERS_JSON` — lista de servidores `[{name, host, port, version, description}]`.
- `ADMIN_USER` / `ADMIN_PASSWORD_HASH` — auth del panel `admin/`.
- `DB_PATH` — ruta SQLite (defecto `/data/whitelist.db`).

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
  4. **Paso manual en el juego** (el panel no toca ningún servidor):
     añadir el nick a la whitelist de PaperMC y pasar mundo e IP por
     mensaje privado en Discord. Nunca publicar IPs en la página.
- Seguridad: `security.checkOrigin: false` en `astro.config.mjs` porque el
  host público es dinámico (túnel playit.gg/Portwarp) y no hay allowlist
  estable; el formulario público no tiene sesión y el admin solo lo usan
  moderadores tras Basic Auth. Si se sirve tras dominio fijo + proxy,
  reactivar `checkOrigin` + `allowedDomains`.

## Servidores

- `SERVERS_JSON` (array `[{name, host?, port?, version?, description?,
  pieIzq?, pieDer?}]`, se parsea por request; inválido o ausente → estado
  vacío en español, la página sigue 200). Verificado en código:
  `src/lib/servidores.ts` + `src/lib/db.ts`.
