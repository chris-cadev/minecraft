# login-auth Specification

## Purpose

Protege nicks whitelisteados con password obligatoria para todos, bloqueando al jugador hasta autenticarse en survival y creative.

## Requirements

### Requirement: Registro y login uniforme obligatorio

El sistema SHALL exigir `/register` al primer ingreso y `/login` en cada ingreso posterior a todo jugador, Java o Bedrock, sin bypass por plataforma.

#### Scenario: Primer ingreso exige registro

- **WHEN** un jugador nuevo entra con nick whitelisteado
- **THEN** debe completar `/register <password> <password>` antes de jugar

#### Scenario: Reingreso exige login

- **WHEN** un jugador registrado vuelve a entrar
- **THEN** debe completar `/login <password>` antes de jugar

#### Scenario: Sin distinción de plataforma

- **WHEN** entra un jugador Java premium, Java no-premium o Bedrock Xbox
- **THEN** el flujo de password es el mismo para todos en fase 1

### Requirement: Estado limbo hasta autenticarse

El sistema SHALL mantener al jugador no autenticado inmóvil, invulnerable, sin chat, sin comandos salvo login/registro y sin acceso al inventario ajeno.

#### Scenario: Bloqueo total en limbo

- **WHEN** un jugador entra sin autenticarse
- **THEN** no puede moverse, recibir ni hacer daño, chatear, usar comandos fuera de `/login` `/register` `/l` `/reg`, ni ver el inventario real

#### Scenario: Password no visible para otros

- **WHEN** un jugador escribe su password
- **THEN** viaja como comando, no como mensaje de chat visible a terceros

### Requirement: Sesión única anti-ocupación

El sistema SHALL impedir que una segunda conexión desplace al jugador ya online con el mismo nick.

#### Scenario: Nick ocupado no desplaza

- **WHEN** un nick ya está online autenticado y otra conexión entra con el mismo nick
- **THEN** la segunda recibe "already online" y la primera sigue jugando

#### Scenario: Ocupación en limbo expira

- **WHEN** una conexión ocupa un nick sin autenticarse hasta el timeout
- **THEN** es pateada y el nick queda libre para el dueño real

### Requirement: Timeout amplio y recuperación por admin

El sistema SHALL usar timeout de login/registro de 60-90s y proveer recuperación por consola sin email.

#### Scenario: Tiempo suficiente en móvil

- **WHEN** un jugador tarda hasta 60s en teclear en móvil/Bedrock
- **THEN** no es pateado antes de completar el login

#### Scenario: Olvido de password recuperable

- **WHEN** un jugador olvida su password y lo pide al operador
- **THEN** el operador puede resetearla con `/authme changepassword <nick> <nueva>` o `/unregister` desde consola
