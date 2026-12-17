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

**Morir sin perderlo todo (cofres de muerte)**

- Al morir con cosas, tus drops + niveles de XP quedan en un **cofre protegido** en (o cerca de) donde moriste. Solo tú puedes abrirlo.
- El chat te dice las **coordenadas** del cofre. Vuelve a pie o con `/back` y **rompe el cofre** para recuperar todo (items + XP).
- Máximo **7 cofres vivos** por jugador: el 8.º libera el más viejo y te avisa.
- Si mueres en el vacío o lava, el cofre aparece en el punto seguro más cercano. Vale igual en Bedrock.

**Volver con `/back` y `/spawn`**

- `/back` — regresa a donde moriste **o** a donde estabas antes de tu último teletransporte (`/home`, `/tpa`).
- Cuesta nada, con **~15s de espera** entre usos (si lo intentas antes, te dice cuánto falta). No funciona en combate.
- Si el punto quedó tapado o peligroso, aterrizas en el punto seguro más cercano.
- `/spawn` — te lleva al **spawn del survival** (la plaza). Mismo destino que el punto público `Spawn` del mapa.

**Ordenar cofres e inventario**

- Java (PC): **doble clic** en un espacio vacío del cofre o inventario lo ordena; **clic de rueda** (botón central) también.
- Todos (incluido Bedrock móvil/consola): `/sort` ordena **tu inventario**; los cofres se ordenan solos al abrirlos.
- Los cofres con candado (BlockProt) no se ordenan si no eres amigo: un extraño recibe rechazo y el contenido queda intacto.

## Eventos mexicanos (calendario)

Nuevos con el stack de eventos MX. Solo survival, Java y Bedrock igual.

**La plaza y cómo llegar**

- La plaza del evento está en el **spawn del survival** (construcción ~7x7 con el cofre del evento en **3, 47, 0**).
- `/spawn` — te lleva a la plaza desde donde estés (también en Bedrock). Hay un punto público `Spawn` en el mapa con las mismas coordenadas.

**Reclamar tu lote (1x por jugador y evento)**

- En la plaza: abre el cofre del evento en **3, 47, 0** y toma tu copia (lote base + pilón presencial). La primera persona **no lo vacía**: cada quien ve su propio lote completo. El cofre abre **tu** lote aunque la plaza esté protegida: click derecho, con o sin item en mano.
- Desde donde estés: `/reclamo` — te da el mismo lote base, sin viajar (el pilón extra es solo en el cofre de la plaza).
- ¿Cuándo es lo próximo? `/proxevento` — te dice el siguiente evento, la fecha y cuánto falta; `/proxevento lista` muestra los que vienen.
- Si llegaste tarde: el **último día de la ventana es repesca** — aún alcanzas tu 1x.
- Segunda reclamada en la misma ventana: se rechaza y te dice que ya lo tienes.

**Avisos**

- Al entrar durante una ventana verás un mensaje privado con qué reclamar y cómo.
- Hay recordatorios periódicos solo mientras la ventana está abierta. Fuera de ventanas, silencio.

**Calendario (America/Tijuana)**

- Grandes (lote completo 1x + placa coleccionable del año): Reyes 5–7 ene, Amor 13–15 feb, Niño 29 abr–1 may, Madres 9–11 may, Grito 14–17 sep, Muertos 31 oct–3 nov, Posadas 16–26 dic, Año Nuevo 30 dic–2 ene.
- Chicas (aviso + mini-detalle temático): Guadalupe 12 dic, Constitución 2–5 feb, Bandera 24 feb, Petrolera 18 mar, Juárez 21 mar, Semana Santa (movible), Trabajo 1 may, Puebla 5 may, Maestro 15 may, Padre/Corpus jun, Raza 12 oct, Revolución 20 nov.
- El loot es de hierro para abajo (nada de diamante/netherita/elytra/tótem): útil en survival, temático de la fecha y con el año en nombre y lore.

Notes:

- The server's Bedrock listener is the playit **NetherNet** tunnel type with
  agent ≥1.2.0 (the old RakNet tunnel broke with Bedrock 26.60, Oct 2026).
  Geyser ≥2.12 defaults its Bedrock transport to NetherNet-compatible settings.
- Java and Bedrock players share one world, one inventory, one chat.
