# Spec Delta

## ADDED Requirements

### Requirement: Copy visible sin rayas comodín de IA
The system SHALL usar en todo el copy visible de `www/src` coma, punto, dos puntos o paréntesis en vez de la raya larga `—` o semirraya `–` como pausa genérica, y SHALL reservar `–` solo para rangos (`1–2 semanas`) y `—` solo como placeholder de dato vacío en tablas admin.

#### Scenario: Títulos sin raya larga
- **WHEN** un visitante lee el `<title>` de cualquier página pública (`index`, `support`, `plugins`, `directo`, `404`, legales)
- **THEN** el título separa nombre y sitio con `·` o `|` (ej. `Cómo jugar con nosotros · Guía privada Minecraft`) y no contiene `—`

#### Scenario: Listas y estados sin raya pausa
- **WHEN** un visitante lee `Donar`, `PluginsTeaser`, `plugins.astro` o avisos de versión
- **THEN** cada ítem usa coma, punto o dos puntos (`Casas sin límite: /sethome, /home`) y no usa `—` como conector entre cláusulas

#### Scenario: Excepciones permitidas
- **WHEN** se revisa `www/src` con grep de `—` y `–`
- **THEN** solo quedan `–` en rangos (`1–2`, `3–16`) y `—` en celdas admin vacías (`s.motivo || '—'`), sin otro uso en copy visible

### Requirement: Copy sin muletillas verbales de IA
The system SHALL evitar en el copy visible estructuras, verbos y adjetivos delatoras de IA, reescribiéndolos con verbo concreto o dato verificable y manteniendo tuteo, voz de grupo y glosario existentes.

#### Scenario: Sin estructuras delatoras
- **WHEN** se revisa todo `www/src` con grep insensible a mayúsculas
- **THEN** no aparecen `no solo… sino también`, `en resumen`, `en conclusión`, `en el mundo actual`, `en la era digital`, `cabe destacar`, `es importante tener en cuenta`, `sin lugar a dudas` en copy visible

#### Scenario: Sin verbos ni adjetivos comodín
- **WHEN** se revisa todo `www/src` con grep insensible a mayúsculas
- **THEN** no aparecen `fomentar`, `potenciar`, `optimizar`, `impulsar`, `abordar`, `profundizar`, `desbloquear`, `crucial`, `fundamental`, `esencial`, `robusto`, `integral`, `innovador`, `vibrante`, `holístico`, `fluido` en copy visible salvo en comentarios de código

#### Scenario: Conectores y tríadas acotados
- **WHEN** un visitante lee un bloque de ayuda o descripción
- **THEN** hay máximo un conector inicial (`Además`, `Asimismo`, `Por otro lado`, `Sin embargo`) por bloque y ninguna enumeración rítmica de tres adjetivos sin ejemplo concreto

### Requirement: Copy sin formato de chatbot
The system SHALL presentar listas, ayudas y vacíos con el formato del sitio y nunca con formato pegado de chatbot (negrita-etiqueta por viñeta, emojis como viñetas ni restos de conversación).

#### Scenario: Sin negritas-etiqueta ni emojis viñeta
- **WHEN** se revisa `www/src/components` y `www/src/pages`
- **THEN** ninguna lista usa `**Etiqueta:** valor` al inicio de cada viñeta ni emojis como marcadores de lista en copy visible

#### Scenario: Sin restos de conversación
- **WHEN** se revisa todo `www/src` con grep
- **THEN** no aparecen `¡Claro! Aquí tienes`, `¿Quieres que lo amplíe`, `¿Quieres que lo adapte`, ni `Como modelo de IA` en copy visible o comentarios renderizados
