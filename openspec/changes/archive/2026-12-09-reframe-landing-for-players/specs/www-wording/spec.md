# Spec Delta

## Purpose

Fija cómo el sitio público nombra y enmarca la guía de entrada para visitantes que ya saben jugar Minecraft, incluida la jerarquía de acciones del Hero y el nombre consistente de la guía en todos los enlaces.

## ADDED Requirements

### Requirement: Landing enmarcada para visitantes que ya juegan
The system SHALL enmarcar la landing y sus encabezados de sección alrededor de "entrar a nuestros mundos" (conectar, acceso, versión), y SHALL NOT usar en copy visible del Hero o de los encabezados de la guía fórmulas que asuman que el visitante no sabe jugar (`desde cero`, `No necesitas saber de videojuegos`, `Cómo jugar Minecraft`).

#### Scenario: Hero sin marco docente
- **WHEN** un visitante lee el Hero
- **THEN** el `h1` y el subtítulo usan la familia `entrar a nuestros mundos` y no contienen `desde cero` ni `No necesitas saber de videojuegos`

#### Scenario: Encabezados de la guía reencuadrados
- **WHEN** un visitante llega a la sección de la guía paso a paso
- **THEN** el kicker y el `h2` usan la familia `Cómo entrar` / `Entrar a nuestros mundos, paso a paso` y los pasos de contenido permanecen intactos

### Requirement: Acceso como acción principal del Hero
The system SHALL mostrar `Pedir acceso` como botón primario del Hero y el enlace a la guía como botón secundario con texto de la familia `Ver cómo entrar`, y SHALL NOT mostrar el label `Empezar el tutorial` en ninguna página.

#### Scenario: Jerarquía de botones
- **WHEN** se renderiza el Hero
- **THEN** `Pedir acceso` lleva el estilo primario y apunta a `#whitelist`, y el enlace a la guía usa estilo secundario y apunta a `#paso1`

#### Scenario: Sin label antiguo
- **WHEN** se busca copy visible en `www/src`
- **THEN** no existe la cadena `Empezar el tutorial` en ningún label, título o descripción

### Requirement: Nombre único de la guía en todos los enlaces
The system SHALL referirse a la sección paso a paso con la familia `Cómo entrar` / `guía` en todo label visible que enlace a ella (Header, Footer, support, 404, ayudas), y SHALL NOT usar la palabra `tutorial` en copy visible; `tutorial` queda solo en nombres internos (componentes, ids, comentarios).

#### Scenario: Enlaces consistentes
- **WHEN** un visitante abre el Header, el Footer, `/support` o la página 404
- **THEN** cada enlace a la guía muestra texto de la familia `Cómo entrar` (p. ej. `Cómo entrar`, `Cómo entrar paso a paso`) y apunta al mismo destino que antes

#### Scenario: Sin tutorial visible
- **WHEN** un visitante lee `LaunchersLibres` o la FAQ de fotos
- **THEN** ve `la guía` / `sigue la guía` en lugar de `el tutorial`

### Requirement: Anclas y rutas estables tras el reencuadre
The system SHALL conservar sin cambios las anclas y rutas existentes (`#empezar`, `#paso1`, `#whitelist`, `/support`) durante el cambio de wording, para que los enlaces ya compartidos fuera del sitio sigan funcionando.

#### Scenario: Enlace externo compartido sobrevive
- **WHEN** un visitante abre `/#paso1` después del cambio de textos
- **THEN** la guía se renderiza en esa misma ancla, sin redirecciones ni 404
