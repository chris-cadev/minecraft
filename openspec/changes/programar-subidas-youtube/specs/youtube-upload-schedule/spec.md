# Spec Delta

## Purpose

Programar la publicación futura de videos del canal desde metadatos editables por el operador, subiendo el archivo cuando haya oportunidad y delegando el momento exacto de publicación a YouTube, con estado local persistente que evita duplicados tras reinicios.

## ADDED Requirements

### Requirement: Intención de programación en el sidecar

El sistema SHALL leer `publish_at` y `timezone` desde `[video]` del `.meta.toml` junto al mp4. `publish_at` vacío significa subir de inmediato como `private`; `timezone` ausente significa `America/Tijuana`.

#### Scenario: Sidecar con fecha y zona explícitas

- **WHEN** el sidecar declara `publish_at = "2026-12-22 18:00"` y `timezone = "America/Tijuana"`
- **THEN** el sistema entiende que el video debe hacerse público el 22 de diciembre a las 18:00 hora de Tijuana

#### Scenario: Sidecar sin fecha

- **WHEN** `publish_at` está vacío o el campo no existe
- **THEN** el video no entra a la cola programada y conserva el flujo actual de subida inmediata como `private`

#### Scenario: Sidecar sin zona

- **WHEN** existe `publish_at` pero falta `timezone`
- **THEN** el sistema aplica `America/Tijuana` como zona por defecto sin rechazar el sidecar

### Requirement: Resolución de zona horaria a offset

El sistema SHALL convertir la hora local indicada a una marca ISO 8601 con offset numérico válido para la fecha elegida, aplicando el horario de verano correspondiente a la zona IANA configurada.

#### Scenario: Fecha en invierno

- **WHEN** se programa `2026-12-22 18:00` en `America/Tijuana`
- **THEN** el valor enviado a YouTube usa el offset `-08:00`

#### Scenario: Fecha en verano

- **WHEN** se programa `2026-07-15 18:00` en `America/Tijuana`
- **THEN** el valor enviado usa el offset `-07:00`, no `-08:00`

### Requirement: Cola persistente e idempotente

El sistema SHALL conservar el estado de cada video programado en un almacén local persistente, identificado por el nombre base del archivo, con estados que distingan pendiente, subido, publicado y fallido.

#### Scenario: Alta única por video

- **WHEN** se registra dos veces el mismo mp4 con fecha programada
- **THEN** existe una sola fila y la segunda operación avisa que ya está programado sin crear un duplicado

#### Scenario: Reinicio sin reprocesar

- **WHEN** el sistema se reinicia y un video ya quedó marcado como subido
- **THEN** ese video no vuelve a subirse

#### Scenario: Cancelar una programación

- **WHEN** se cancela un video aún pendiente
- **THEN** deja de aparecer en la cola y nunca se sube

### Requirement: Publicación delegada a YouTube

El sistema SHALL enviar la fecha futura como `publishAt` junto con privacidad `private` en la subida, de modo que la publicación real ocurra en YouTube sin necesidad de proceso local a esa hora.

#### Scenario: Subida anticipada

- **WHEN** se sube el video con `publishAt` dos días antes de la fecha
- **THEN** YouTube conserva el video en privado y lo hace público solo en la fecha indicada

#### Scenario: Máquina apagada a la hora de publicación

- **WHEN** la computadora está apagada cuando llega la fecha programada
- **THEN** el video se publica igual en YouTube

#### Scenario: Fecha ya vencida

- **WHEN** se intenta programar con una fecha igual o anterior a la hora actual
- **THEN** la operación falla con un mensaje que pide una fecha futura y no registra la fila

### Requirement: Subida bajo demanda

El sistema SHALL exponer una acción manual que sube los videos pendientes cuando el operador la invoca, sin exigir un servicio residiendo permanentemente, y SHALL registrar el identificador devuelto por YouTube antes de marcar el video como subido.

#### Scenario: Subir pendientes

- **WHEN** el operador invoca la acción de subida y hay un video pendiente
- **THEN** se sube el archivo, se guarda su identificador de YouTube y el estado pasa a subido

#### Scenario: Sin pendientes

- **WHEN** el operador invoca la acción de subida y la cola está vacía
- **THEN** la operación termina correctamente con un mensaje que indica que no hay nada por subir

#### Scenario: Fallo de subida

- **WHEN** la subida falla por red, cuota o autenticación
- **THEN** el video sigue marcado como pendiente o fallido, con el motivo visible, y nunca queda marcado como subido

### Requirement: Operación segura por comandos

El sistema SHALL exponer comandos para listar, registrar, cancelar, consultar estado y comprobar la instalación, con mensajes accionables cuando falte el binario, el token o el archivo mp4.

#### Scenario: Lista legible

- **WHEN** el operador lista la cola
- **THEN** ve para cada video la fecha local, el estado y, si ya se subió, su identificador de YouTube

#### Scenario: Diagnóstico sin dependencias

- **WHEN** falta el binario de subida, el token OAuth o el mp4
- **THEN** el comando de diagnóstico nombra exactamente qué falta y cómo corregirlo, sin traceback

### Requirement: Secretos y superficie reducida

La ruta programada SHALL usar únicamente el permiso de subida a YouTube y SHALL mantener credenciales y tokens fuera del repositorio y fuera de la imagen del contenedor.

#### Scenario: Sin secretos versionados

- **WHEN** se revisa el estado del repositorio tras programar y subir
- **THEN** ni el token ni las credenciales aparecen como cambios

#### Scenario: Contenedor sin superficie de red entrante

- **WHEN** corre el contenedor de subida
- **THEN** no publica puertos hacia la red y no recibe el socket del daemon de contenedores
