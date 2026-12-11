# tributes-sky Specification

## Purpose

Reemplazo del mensaje vanilla de muerte en survival: chat en espanol Tijuana casual, holo personal enfrente de cada viewer y canon local, sin tocar tumbas ni balance. Los homenajes son por muerte, sin ceremonias ni referencias externas.

## Requirements

### Requirement: Reemplazo del mensaje de muerte, no fin de dia
El sistema SHALL reaccionar a cada `PlayerDeathEvent` en survival mostrando el mensaje propio en ese momento; no existe ceremonia de fin de dia ni resumen diario, y no hace referencia a Hunger Games: solo reemplaza el mensaje vanilla con guiños (nombre en el cielo + canonazo).

#### Scenario: Muere un jugador en overworld
- WHEN un jugador muere en survival overworld
- THEN cada jugador online recibe mensaje chat en espanol con el nombre del caido en menos de 2 segundos.

### Requirement: Solo superficie y The End
El sistema SHALL mostrar el holograma en cielo solo a viewers en superficie del overworld o en cualquier punto de The End. Viewers bajo techo/cueva y en Nether SHALL recibir solo chat, sin holo. El boom es sonido de mundo en el punto de muerte: solo se oye por cercania (atenuado por distancia).

#### Scenario: Viewer en cueva
- WHEN el viewer esta bajo techo (Y < highestY-2 o lightFromSky == 0) al momento de la muerte
- THEN no se le muestra holo pero si chat.

#### Scenario: Viewer en The End
- WHEN el viewer esta en The End al momento de la muerte
- THEN se le muestra holo aunque no haya cielo clasico.

#### Scenario: Nether tratado como cueva
- WHEN el viewer esta en Nether
- THEN nunca recibe holo, solo chat.

#### Scenario: Creative excluido
- WHEN la muerte ocurre en la instancia creative
- THEN no se muestra nada de este sistema (survival-only).

### Requirement: Un holo personal por viewer, enfrente
El sistema SHALL crear UN holograma personal por cada viewer (superficie overworld o End + permiso `mxtributes.see`), posicionado 4 bloques enfrente de sus ojos (tunable `holo-distance` como distancia MAXIMA, +0.5Y para no tapar la mira), visible solo para ese viewer, y ahi SHALL quedar fijo 12 segundos (el render lo orienta al viewer). Si hay bloques en medio, el holo se SHALL reubicar al aire libre delante del bloqueo (anti-bloqueo `add-holo-always-visible`), nunca adentro del bloque. El boom suena UNA sola vez en el punto de muerte (sonido de mundo con atenuacion real por distancia, no per-viewer).

#### Scenario: Dos jugadores juntos
- WHEN dos viewers estan juntos al morir alguien
- THEN cada uno ve su propio holo enfrente (privado, no compartido).

#### Scenario: El muerto lo ve donde muere
- WHEN el caido esta en superficie al morir (el mismo es viewer)
- THEN su holo personal aparece enfrente de el ahi 12s; si reaparece lejos despues, el holo queda estatico en el sitio (no sigue).

### Requirement: Holo efimero estatico y no invasivo
El holograma SHALL tener maximo 3 lineas de texto mas la cabeza del caido (player head por encima del texto), quedar fijo 12 segundos (tunable 8-20) y borrarse solo; SHALL desaparecer al disable/reload sin dejar fantasmas. Si la skin no resuelve (modo offline), SHALL mostrar el head default sin romper el show. Si el viewer se desconecta, su holo igual se borra a los 12s.

#### Scenario: Auto-limpieza
- WHEN pasan 12s desde la muerte
- THEN ningun viewer sigue viendo el holo.

### Requirement: Boom calibrado donde suena
El sistema SHALL reproducir el canon de los Juegos UNA vez en el punto de muerte como sonido de mundo (`ENTITY_GENERIC_EXPLODE`, volumen 1.0, pitch 0.5, categoria MASTER): explosion profunda con atenuacion real por distancia. Quien esta lejos no lo oye; quien esta cerca lo oye como canon.

#### Scenario: Solo se oye cerca
- WHEN un jugador muere lejos de otros (a mas de 16 bloques)
- THEN los lejanos no oyen nada; los cercanos oyen el canon profundo (radio 16 con volumen 1.0).

### Requirement: Cola de mensajes sin solape
El sistema SHALL encolar muertes simultaneas y mostrarlas en secuencia (un tributo a la vez global, FIFO); una muerte nueva durante un show activo SHALL esperar su turno en vez de encimarse.

#### Scenario: Dos muertes al mismo tiempo
- WHEN dos jugadores mueren con 2 segundos de diferencia
- THEN el segundo tributo se muestra al terminar el primero, en orden de llegada, sin holos/booms encimados.

### Requirement: Reemplazo del mensaje default de muerte
El sistema SHALL suprimir el broadcast vanilla de muerte (`deathMessage` en null) y reemplazarlo por el mensaje propio en espanol Tijuana casual; no SHALL existir doble mensaje (vanilla + tributo).

#### Scenario: Sin doble mensaje
- WHEN muere un jugador
- THEN el chat muestra solo el mensaje propio, nunca el "Player was slain by..." vanilla.
- THEN el mensaje no menciona Hunger Games ni tributos: solo el nombre del caido en tono Tijuana casual.

### Requirement: Mensaje segun causa de muerte, en espanol
El sistema SHALL usar la causa de muerte (`LastDamageCause` + asesino cuando aplique) para elegir el mensaje en espanol Tijuana casual; cada causa comun (golpe, flecha, caida, fuego, lava, ahogado, explosion, mob, vacio, etc.) SHALL tener su variante traducida, con fallback generico para causas raras.

#### Scenario: Muerte por caida
- WHEN un jugador muere por dano de caida
- THEN el chat muestra su variante en espanol (ej. "El <caido> se dio un piso bien dado, ni modo."), no el "hit the ground too hard" vanilla.

#### Scenario: Asesinado por otro jugador
- WHEN un jugador mata a otro en PvP
- THEN el mensaje incluye al asesino (ej. "El <asesino> se echo al <caido>, ni modo.").

#### Scenario: Causa rara
- WHEN la causa no esta en el catalogo
- THEN se usa el mensaje generico ("Se nos fue el <caido>, ni modo.").

### Requirement: Textos en espanol Tijuana casual
Todos los textos visibles (chat, holo) SHALL estar en espanol, tono Tijuana casual, sin AI filler; incluir nombre del caido. No hay conteo de en pie: es survival con respawn y el numero no significa nada. No hay Title en pantalla: el anuncio es el holo en el cielo + chat.

#### Scenario: Tono
- WHEN muere "Pedro"
- THEN el chat muestra algo como "Se nos fue el Pedro, ni modo." (no "Un tributo ha caido: Pedro").
