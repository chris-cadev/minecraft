# Spec Delta

## MODIFIED Requirements

### Requirement: Información de versión y conteo sin mentir
The system SHALL mostrar versión y conteo con una sola fórmula en todo el sitio, sin hardcodear `3 mundos` ni triplicar `ahora 26.4` con variantes.

#### Scenario: Versión con una sola fórmula
- **WHEN** un visitante lee Hero, ServerGrid o Tutorial
- **THEN** ve `última estable que anunciamos en Discord (ahora 26.4)` con la misma redacción y sin `que anuncia Discord`

#### Scenario: Conteo no hardcodeado
- **WHEN** hay N mundos configurados o cero
- **THEN** el título y la tarjeta Discord usan el número real o un genérico `mundos entre amigos`, nunca `3 mundos` fijo

## ADDED Requirements

### Requirement: Periodo de migración anunciado en todo el sitio
The system SHALL anunciar el periodo de migración a cada versión nueva como `un mes`, con la misma redacción en todo el sitio, y SHALL NOT mantener fórmulas de `1–2 semanas` donde se pida esperar.

#### Scenario: Periodo de un mes donde se pide esperar
- **WHEN** un visitante lee la línea de versión en RulesFaq, Tutorial o EntradaRapida
- **THEN** ve el periodo `un mes` (p. ej. `espera un mes y no actualices hasta el aviso en Discord`) y ninguna fórmula de `1–2 semanas`

#### Scenario: Sin restos del periodo anterior
- **WHEN** se busca `semanas` en el copy visible de `www/src`
- **THEN** no aparece el periodo de migración anterior a nuevas versiones
