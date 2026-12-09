# Spec Delta

## ADDED Requirements

### Requirement: Uso restringido de "amigos" en el copy público
The system SHALL usar las palabras `amigo(s)` / `entre amigos` / `para amigos` solo en contextos de privacidad, acceso o confianza donde aportan significado, y SHALL NOT usarlas como adorno general en hero, navegación, descripciones o divisores.

#### Scenario: Visitante abre la portada
- **WHEN** un visitante abre `/` en desktop
- **THEN** el header, hero, tutorial y divisores no contienen "amigos" salvo en el aviso de privacidad "No la compartas fuera del grupo" y referencias funcionales a whitelist/invitación

#### Scenario: Visitante abre una página legal o de ayuda
- **WHEN** un visitante abre `/terms-of-service`, `/privacy-policy` o `/support`
- **THEN** "amigos/grupo" aparece como máximo una vez por página y solo para explicar carácter privado, whitelist o no-compartir direcciones

#### Scenario: Búsqueda de sobreuso
- **WHEN** se busca `amig` (insensible a mayúsculas) en `www/src/pages` y `www/src/components`
- **THEN** el total de coincidencias en copy visible es <= 8 y ninguna está en `title`/`description` meta salvo `/terms-of-service` si se conserva por SEO privado

### Requirement: Redacción neutra por defecto
The system SHALL sustituir cada mención eliminada de "amigos" por una formulación neutra equivalente sin cambiar navegación, estructura ni funcionalidad.

#### Scenario: Sustituciones aplicadas
- **WHEN** un visitante lee cualquier página reescrita
- **THEN** ve "servidor privado", "mundo privado", "con whitelist", "fuera del grupo", "otros jugadores" o "personas que autorices" donde antes decía "amigos", con el mismo significado de acceso

#### Scenario: Comandos que contienen "friends" se preservan
- **WHEN** un visitante lee `/plugins` o el teaser en `/`
- **THEN** el comando literal `/bp friends` sigue documentado tal cual, pero el texto alrededor no repite "amigos" (usa "personas que autorices / por nombre")

#### Scenario: Tono y SEO preservados
- **WHEN** un visitante abre cualquier página reescrita
- **THEN** el tono Tijuana-casual ("banda", "arre", "ponte trucha") y los `title`/`description` siguen siendo claros y en español, sin rutas ni jerarquía de headings alteradas
