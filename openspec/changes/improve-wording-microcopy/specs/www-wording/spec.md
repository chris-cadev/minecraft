# Spec Delta

## Purpose

Fija la voz, terminología y microcopy de todo el sitio público para que un amigo no técnico entienda cómo entrar sin fricción ni contradicciones.

## ADDED Requirements

### Requirement: Voz única en primera persona plural con tuteo amistoso
The system SHALL usar en todas las páginas públicas voz de grupo (`te ayudamos`, `te pasamos`) con tuteo casual de Tijuana, sin mezclar `yo explico` con `nosotros` ni sistema frío.

#### Scenario: Hero mantiene voz de grupo
- **WHEN** un visitante lee el Hero y las ayudas
- **THEN** el texto usa `te` / `nosotros` y nunca `yo explico` ni impersonales fríos en CTAs de ayuda

#### Scenario: Sin frialdad técnica en estados
- **WHEN** un servidor no responde o un comando falla
- **THEN** el mensaje explica qué hacer en tono amigo en vez de solo `Sin respuesta` o `tema de rango`

### Requirement: Glosario único en todo el sitio
The system SHALL usar siempre los mismos 5 términos: `nick` para jugador, `mundos` para juegos, `Pedir acceso` como único CTA, `aviso en Discord` para versión y noticias, `contraseña` (comando queda `/register`).

#### Scenario: CTA único de acceso
- **WHEN** un visitante ve Hero, Paso 2, Whitelist, Términos o confirmación
- **THEN** el botón y el encabezado dicen `Pedir acceso` o `Pide acceso`, nunca `Pedir whitelist` como acción principal

#### Scenario: Nick y mundos consistentes
- **WHEN** un visitante lee Hero, ServerGrid, Tutorial, Support o formularios
- **THEN** ve `nick` y `mundos`, nunca `nombre exacto de jugador`, `servidores` dirigido al jugador ni `tu jugador`

### Requirement: Copy sin vicios que frenan
The system SHALL evitar pleonasmo, tautología, solecismo y muletillas en copy visible: sin `PC con Windows... En móvil también`, sin `privado solo para amigos`, sin `solo entra quien apuntemos`, sin `abre normal`.

#### Scenario: Hero sin contradicción PC/móvil
- **WHEN** un visitante lee `¿Qué necesitas?`
- **THEN** ve `PC o móvil` como opciones, no `Un PC... En móvil también se puede`

#### Scenario: Régimen y adverbio correctos
- **WHEN** un visitante lee avisos y errores
- **THEN** ve `a quien apuntemos`, `abre bien`, `contraseña`, sin `password` fuera de comandos ni dobles `Solo...Solo` seguidos

### Requirement: Información de versión y conteo sin mentir
The system SHALL mostrar versión y conteo con una sola fórmula en todo el sitio, sin hardcodear `3 mundos` ni triplicar `ahora 1.21` con variantes.

#### Scenario: Versión con una sola fórmula
- **WHEN** un visitante lee Hero, ServerGrid o Tutorial
- **THEN** ve `última estable que anunciamos en Discord (ahora 1.21)` con la misma redacción y sin `que anuncia Discord`

#### Scenario: Conteo no hardcodeado
- **WHEN** hay N mundos configurados o cero
- **THEN** el título y la tarjeta Discord usan el número real o un genérico `mundos entre amigos`, nunca `3 mundos` fijo

### Requirement: IP pública vs privada explícita
The system SHALL dejar claro en ServerGrid, Paso 3 y Support si la dirección se copia de la página o se recibe por privado, sin decir ambas a la vez.

#### Scenario: Sin contradicción de IP
- **WHEN** un visitante compara Servidores, Paso 3C y Support
- **THEN** los tres dicen el mismo mecanismo: o bien `copia aquí` o bien `te la pasamos por privado`, con aviso `no la compartas fuera del grupo` una sola vez

### Requirement: Placeholders honestos nunca como contenido final
The system SHALL no mostrar al visitante `Aquí irá foto`, `Enlace a tu launcher` ni botones a `#p1`; usa `Foto pendiente de la banda` o enlace real.

#### Scenario: Sin fotos pendientes visibles como final
- **WHEN** un visitante abre el Tutorial
- **THEN** no ve `Aquí irá foto:` en ninguna caption; ve foto real o `Foto pendiente de la banda`

#### Scenario: Sin CTA muerto
- **WHEN** un visitante ve `Launcher alternativo` o enlaces de descarga
- **THEN** cada enlace lleva a una URL real fuera o a una sección real, nunca a `#p1` autorreferencial

### Requirement: Microcopy de formularios y vacíos accionable
The system SHALL dar en cada campo, error, vacío y confirmación qué hacer después, con ejemplo `Lucia_7` y siguiente paso a Discord o Paso 3.

#### Scenario: Ayuda de nick accionable
- **WHEN** un visitante duda en el campo nick
- **THEN** la ayuda dice `Tal cual lo escribes al entrar, p. ej. Lucia_7. Revisa mayúsculas` y el error preserva lo escrito

#### Scenario: Vacío de servidores guía a Discord
- **WHEN** no hay mundos visibles
- **THEN** el vacío usa el mismo título que el home (`Aún no hay mundos visibles`) y dice `pregunta en Discord` con enlace

#### Scenario: Confirmación orienta espera
- **WHEN** un visitante pide acceso con éxito
- **THEN** la confirmación dice `¡Apuntado!` más `te avisamos por privado en Discord` y sugiere `mira el Paso 3 mientras tanto`, no `Repasar el paso 3` en seco
