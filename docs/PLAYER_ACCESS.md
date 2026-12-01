# Player access

Share the address from `mise run tunnel:status` (default playit.gg free):

- **Java Edition:** Multiplayer → Add Server → paste the full `host:port`
  (looks like `something.at.ply.gg:12345`). No mods or extra software needed.
- **Address (fill in after `tunnel:start`):** `(not published yet — run `mise run tunnel:status`)`
- Java **survival** (principal): mismo host, puerto **25565**, Bedrock **19132** (vía NetherNet).
- Java **creativo** (plano): mismo host, puerto **25566**, Bedrock **19133** directo (sin túnel por ahora — solo red local/VPN; pedir túnel si hace falta exponerlo).

- **Server version:** see `MC_VERSION` in `.env` (clients must match major version; both servers run 26.3).

## Bedrock (same world, via Geyser)

Bedrock clients join the **same world** through Geyser, with Floodgate so no
Java (Microsoft) account is needed — any Bedrock player you invite can join.

- **Bedrock address:** same host as Java, port **19132** (UDP). If the tunnel
  publishes a separate Bedrock port, use exactly what `mise run tunnel:status`
  shows.
- In-game: Play → Servers → Add Server with that address + port.

## Primer ingreso: registra tu password

1. Entra con tu nick whitelisteado (Java premium o no-premium, mismo nick siempre).
2. Escribe `/register <password> <password>` (dos veces la misma).
3. En siguientes sesiones: `/login <password>`.
4. Tienes 60 segundos; si te patea por tiempo, vuelve a entrar e inténtalo de nuevo.

## No-premium (sin cuenta Mojang/Microsoft)

Funciona en survival y creative, sin mods:

1. En tu launcher offline pon EXACTO el nick que te whitelisteamos (mayusculas importan).
2. Entra con la direccion Java normal y haz `/register` / `/login` igual que todos.
3. Tu skin se restaura sola si tu nick coincide con una cuenta premium; si no, pide `/skin set <nick-premium>` a un operador o usa `/skin set <url>` cuando este habilitado.
4. Si tu nick no esta en whitelist, el server te rechaza antes del login (anti-robo de nick).

## Comandos de juego (survival)

Nuevos en `add-gameplay-plugins`. Igual para Java y Bedrock, sin mods.

**Homes — sin límite**

- `/sethome [nombre]` — guarda el punto donde estás (sin nombre usa "default").
- `/home [nombre]` — teletransporta a tu home; `/homes` abre el menú; `/delhome <nombre>` borra uno.
- Sin límite: tantos homes como quieras.

**Ir a ver a otro jugador**

- `/tpa <jugador>` — pide teletransportarte a esa persona; `/tpahere <jugador>` — pide que venga a ti.
- El otro acepta con `/tpaccept` (o los botones clickeables del chat) o rechaza con `/tpdeny`. Sin respuesta, la petición caduca sola.

**Intercambiar objetos**

- `/trade <jugador>` — abre la ventana de intercambio. Los dos deben confirmar antes de que cambie nada; si alguien cancela o se desconecta, todo vuelve a su dueño.

**Cofres y puertas (sin comandos)**

- Agacha (Shift) + click derecho sobre un cofre, puerta, carro, forno... → menú de bloqueo.
- Bloquea y añade amigos por nombre: tus amigos pueden abrir; el resto no. Los cofres bloqueados no se vacían con hopper ni les afectan explosiones.
- `/bp` — tus bloques protegidos; `/bp friends` — amigos por defecto.

**Waypoints (puntos del mapa compartidos)**

- `/wp` — lista de puntos; `/wp add ~ ~ ~ "<lista>" "<nombre>"` — crea un punto donde estás.
- Los puntos nacen **Global** (los ven todos); para dejarlo privado: `/wp edit waypoint minecraft:overworld "<lista>" "<nombre>" set visibility local`.
- `/wp navigate minecraft:overworld "<lista>" "<nombre>" bossbar` — barra arriba con la dirección hacia el punto (sin mod, también en Bedrock).
- `/wp remove minecraft:overworld "<lista>" "<nombre>"` — borra; `/wp help <tema>` — ayuda.

**Talar y minar en cadena (Shift + mantener)**

- Con **hacha** y agachado (Shift), rompe un tronco → cae todo el árbol, hojas incluidas **y se replanta una sapling de ese mismo árbol al pie del tronco** (con las saplings que el árbol soltó; Timberella).
- Con **pico** y agachado, rompe un bloque de mineral → se rompe la veta entera conectada (máximo 64 bloques).
- Se comporta como minar a mano: Fortune y Seducción del toque ruedan por bloque, la durabilidad baja por bloque (con protección si la herramienta está por romperse) y **la experiencia sale igual**.
- Sin Shift solo rompes el bloque de siempre. Con pala y Shift limpias 3×3 de tierra y arena.
- Timberella solo tala árboles naturales: casas y construcciones intactas.

**Dormir = amanecer (sin comando)**

- En survival, cuando el 20% de los jugadores conectados está durmiendo, la noche salta sola hasta la mañana. No hay comando: solo duerme.

Notes:

- The server's Bedrock listener is the playit **NetherNet** tunnel type with
  agent ≥1.2.0 (the old RakNet tunnel broke with Bedrock 26.60, Oct 2026).
  Geyser ≥2.12 defaults its Bedrock transport to NetherNet-compatible settings.
- Java and Bedrock players share one world, one inventory, one chat.
