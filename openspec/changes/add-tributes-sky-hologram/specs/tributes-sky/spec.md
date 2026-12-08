# tributes-sky

## ADDED Requirements

### Requirement: Reemplazo del mensaje de muerte, no fin de dia
El sistema SHALL reaccionar a cada `PlayerDeathEvent` en survival mostrando el mensaje propio en ese momento; no existe ceremonia de fin de dia ni resumen diario, y no hace referencia a Hunger Games: solo reemplaza el mensaje vanilla con guiños (nombre en el cielo + canonazo).

#### Scenario: Muere un jugador en overworld
- WHEN un jugador muere en survival overworld
- THEN cada jugador online recibe Title + mensaje chat en espanol con el nombre del caido en menos de 2 segundos.

### Requirement: Solo superficie y The End
El sistema SHALL mostrar el holograma en cielo solo a viewers en superficie del overworld o en cualquier punto de The End. Viewers bajo techo/cueva y en Nether SHALL recibir solo Title + sonido suave + chat, sin holo.

#### Scenario: Viewer en cueva
- WHEN el viewer esta bajo techo (Y < highestY-2 o lightFromSky == 0) al momento de la muerte
- THEN no se le muestra holo pero si Title + chat.

#### Scenario: Viewer en The End
- WHEN el viewer esta en The End al momento de la muerte
- THEN se le muestra holo aunque no haya cielo clasico.

#### Scenario: Nether tratado como cueva
- WHEN el viewer esta en Nether
- THEN nunca recibe holo, solo Title + chat.

#### Scenario: Creative excluido
- WHEN la muerte ocurre en la instancia creative
- THEN no se muestra nada de este sistema (survival-only).

### Requirement: Un holo por punto cercano (deduplicacion)
El sistema SHALL agrupar viewers a menos de R bloques (default 8, tunable) en un cluster y mostrar UN solo holograma + UN solo boom por cluster, posicionado en el centroide +10Y, visible solo a los miembros del cluster.

#### Scenario: Dos jugadores juntos
- WHEN dos viewers estan a 3 bloques entre si al morir alguien
- THEN ven un unico holo compartido, no dos encimados.

#### Scenario: Jugadores separados
- WHEN dos viewers estan a mas de R bloques
- THEN cada uno (o cada cluster) ve su propio holo en su cielo.

### Requirement: Holo efimero y no invasivo
El holograma SHALL tener maximo 3 lineas de texto mas la cabeza del caido (player head por encima del texto), durar 12 segundos (tunable 8-20) y borrarse solo; SHALL desaparecer al disable/reload sin dejar fantasmas. Si la skin no resuelve (modo offline), SHALL mostrar el head default sin romper el show.

#### Scenario: Auto-limpieza
- WHEN pasan 12s desde la muerte
- THEN ningun viewer sigue viendo el holo.

### Requirement: Boom calibrado donde suena
El sistema SHALL reproducir el canon en la posicion del cluster/viewer con volumen 1.0, pitch 0.7, categoria MASTER, de modo que cada miembro del cluster (max a R=8 bloques) lo oiga al mismo nivel dentro del radio 16.

#### Scenario: Volumen uniforme en cluster
- WHEN un cluster tiene miembros a hasta 8 bloques del centro
- THEN todos oyen el boom sin atenuacion relevante (dentro del radio 16 con volume 1.0).

### Requirement: Cola de mensajes sin solape
El sistema SHALL encolar muertes simultaneas y mostrarlas en secuencia (un tributo a la vez por cluster, FIFO); una muerte nueva durante un show activo SHALL esperar su turno en vez de encimarse.

#### Scenario: Dos muertes al mismo tiempo
- WHEN dos jugadores mueren con 2 segundos de diferencia
- THEN el segundo tributo se muestra al terminar el primero, en orden de llegada, sin dos holos/booms encimados en el mismo cluster.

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
Todos los textos visibles (Title, chat, holo) SHALL estar en espanol, tono Tijuana casual, sin AI filler; incluir nombre del caido y conteo de en pie cuando se conozca.

#### Scenario: Tono
- WHEN muere "Pedro"
- THEN el chat muestra algo como "Se nos fue el Pedro, ni modo. Quedan 11 en pie." (no "Un tributo ha caido: Pedro").
