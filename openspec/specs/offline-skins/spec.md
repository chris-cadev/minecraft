# offline-skins Specification

## Purpose

Permite que amigos con Minecraft Java no-premium entren a survival y creative en modo offline viendo sus skins restauradas, sin romper el login con password ni el crossplay con Bedrock.

## Requirements

### Requirement: Entrada no-premium en ambas instancias
El sistema SHALL permitir que jugadores Java sin cuenta Mojang/Microsoft entren a survival y creative cuando presenten un nick whitelisteado.

#### Scenario: No-premium whitelisteado entra a survival
- **WHEN** un jugador no-premium con nick en whitelist se conecta a survival con `online-mode=false`
- **THEN** el server lo acepta y lo lleva al flujo AuthMe en vez de rechazarlo por autenticacion Mojang

#### Scenario: No-premium entra a creative
- **WHEN** un jugador no-premium con nick en whitelist se conecta a creative
- **THEN** el server lo acepta con las mismas reglas que survival (whitelist + AuthMe)

### Requirement: Skins restauradas para Java offline
El sistema SHALL mostrar la skin premium asociada al nick a todo jugador Java offline, y SHALL ofrecer `/skin set` como alternativa cuando no exista match.

#### Scenario: Nick con cuenta premium ve su skin
- **WHEN** `Chris123` no-premium entra con el nick de una cuenta premium existente
- **THEN** todos los jugadores Java ven la skin Mojang de esa cuenta en vez de Steve/Alex

#### Scenario: Jugador elige skin custom
- **WHEN** un whitelisteado ejecuta `/skin set <nick|url>` con una skin valida
- **THEN** el sistema aplica esa skin y la persiste entre reinicios

### Requirement: Login AuthMe sigue obligatorio
El sistema SHALL exigir `/register` en el primer ingreso y `/login` en cada reingreso a todo jugador offline, sin bypass por plataforma.

#### Scenario: Offline en limbo hasta login
- **WHEN** un jugador offline entra sin autenticarse
- **THEN** queda inmovil, invulnerable y sin chat/comandos salvo `/login` `/register` hasta autenticarse

#### Scenario: Nick ocupado no desplaza
- **WHEN** un nick ya esta online autenticado y otra conexion entra con el mismo nick
- **THEN** la segunda es rechazada y la primera sigue jugando

### Requirement: Crossplay Bedrock intacto
El sistema SHALL mantener el acceso Bedrock via Geyser/Floodgate y la visibilidad mutua de skins entre Java y Bedrock.

#### Scenario: Bedrock ve skins Java restauradas
- **WHEN** un jugador Bedrock mira a un Java offline con skin restaurada
- **THEN** Geyser le muestra la skin convertida en vez de Steve

#### Scenario: Java ve skin Bedrock
- **WHEN** un jugador Java mira a un jugador Bedrock con vestidor custom
- **THEN** ve la skin Bedrock convertida sin intervencion de SkinsRestorer

### Requirement: Whitelist como anti-spoofing
El sistema SHALL mantener `white-list=true` forzado en ambas instancias y rechazar nicks no whitelisteados aunque el modo sea offline.

#### Scenario: Spoofing sin whitelist es rechazado
- **WHEN** alguien intenta entrar con el nick de otro sin estar whitelisteado
- **THEN** el server lo rechaza antes de AuthMe con mensaje de no estar en whitelist
