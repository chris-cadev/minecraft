# www-tone Specification

## Purpose

Fija el tono entre amigos con tuteo tijuanense casual para que la guía se sienta de la banda sin perder claridad ni caer en vulgaridad.

## Requirements

### Requirement: Tuteo con nosotros cooperativo y sin usted
The system SHALL usar `tú` y `nosotros` en todo el sitio público (`pide, revisa, manda` + `te avisamos, te hacemos paro`) y nunca `usted`, `deberá` ni infinitivo frío como orden principal.

#### Scenario: Pasos en imperativo tú
- **WHEN** un visitante lee un paso del Tutorial, Hero o Support
- **THEN** ve imperativos en `tú` (`pide, copia, revisa, pregunta`) y no ve `rellenar, contactar` como orden ni `usted/escriba`

#### Scenario: Sin ustedeo accidental
- **WHEN** se revisa todo `www/src` con grep
- **THEN** no aparecen `usted, les pedimos, se recomienda, deberá, Estimado` fuera de citas literales

### Requirement: Imperativo suavizado y escritura clara
The system SHALL suavizar cada orden con acompañamiento (`porfa, quédate tranqui, te ayudamos`), frases cortas en voz activa y afirmativo antes que doble negación.

#### Scenario: Error con calma tijuanense
- **WHEN** un visitante falla (60 segundos, whitelist, Java, versión)
- **THEN** el mensaje dice qué hacer + calma (`vuelve a entrar, quédate tranqui`) en vez de solo `te expulsa` o `está roto`

#### Scenario: Sin gerundios encadenados
- **WHEN** un visitante lee ayudas y descripciones
- **THEN** no ve cadenas como `explica moverse, pegando` ni párrafos de más de 30 palabras por idea

### Requirement: Léxico tijuanense por niveles
The system SHALL usar solo marcas `fine-anywhere` en voz UI (`arre, compa, banda, cura/curada, hacer paro, qué onda/quiubo, ponte trucha, tranqui, suave`) y citar lo `friends-only` o grosero solo como ejemplo, nunca en botones o pasos.

#### Scenario: Marcas seguras en puntos de dolor
- **WHEN** un visitante lee una ayuda, un vacío o una confirmación
- **THEN** puede ver `arre, banda, compa, ponte trucha, te hacemos paro` con sentido claro y sin necesitar glosario

#### Scenario: Sin vulgaridad en UI
- **WHEN** se revisa todo `www/src` con grep
- **THEN** no aparecen `wey, güey, qué pedo, a huevo, pinche` en botones, pasos, labels o errores; solo citados como ejemplo de chat si aplica

### Requirement: Inclusividad y spanglish acotado
The system SHALL alternar `banda` y `nick` (neutros) con `compa, carnal, morro/morra` y reservar spanglish funcional (`guachar, raite, parquear`) para ejemplos, no para instrucciones críticas.

#### Scenario: Crew neutra por defecto
- **WHEN** un visitante lee Hero, Discord o confirmación de acceso
- **THEN** ve `banda` o `nick` como forma grupal y no solo masculinos (`compas, morros`) en todos los encabezados

#### Scenario: Dirección exacta sin slang
- **WHEN** un visitante copia `host:puerto` o elige versión
- **THEN** la instrucción usa verbo literal (`copia tal cual, elige`) y no `guacha, ponte trucha` como verbo principal
