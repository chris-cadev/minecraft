# www-admin-csrf Specification

## Purpose

Evita que un sitio externo ejecute acciones del panel admin usando la sesión Basic Auth cacheada del moderador, sin añadir login nuevo ni fricción.

## Requirements

### Requirement: Token CSRF firmado en acciones admin
The system SHALL exigir un token oculto `__csrf` firmado (usuario + timestamp + secreto) en cada POST a `/api/admin/*` y rechazar con 403 los POSTs sin token válido, sin ejecutar la acción.

#### Scenario: Acción admin con token válido
- **WHEN** un moderador autenticado envía decidir/reintentar/reabrir/donación con `__csrf` vigente
- **THEN** el sistema ejecuta la acción y redirige como hoy

#### Scenario: POST cross-site sin token se bloquea
- **WHEN** un POST a `/api/admin/*` llega sin `__csrf` o con firma inválida o expirada
- **THEN** el sistema responde 403 sin cambiar datos ni revelar contenido

### Requirement: Verificación de origen en admin
The system SHALL verificar `Origin`/`Referer` contra el host propio en POSTs admin y bloquear los de origen externo o ausente sospechoso sin ejecutar la acción.

#### Scenario: POST mismo-origen pasa
- **WHEN** un POST admin trae `Origin` del propio host o del túnel local permitido
- **THEN** el sistema continúa a la verificación de token

#### Scenario: POST cross-site se bloquea
- **WHEN** un POST admin trae `Origin` externo
- **THEN** el sistema responde 403 sin cambiar datos
