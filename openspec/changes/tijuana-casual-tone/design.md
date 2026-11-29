# Design

## Context

Ver `proposal.md - Why`. El sitio ya tutea tras `improve-wording-microcopy` (25/25) y no usa `wey` en UI; falta calor tijuanense sistemático. Restricción: solo copy en `.astro` públicos, sin lógica ni estilos.

## Goals / Non-Goals

**Goals:**
- Sistematizar `tú` + `nosotros` y suavizadores en pasos, errores y confirmaciones.
- Aplicar lista cerrada TJ por niveles con grep verificable.

**Non-Goals:**
- No reordenar secciones ni cambiar IA o flujo de conversión.
- No tocar `lib/`, APIs, DB, env ni CSS.

## Decisions

- Lista cerrada por niveles sobre slang libre: usar `arre, compa, banda, cura, paro, qué onda, ponte trucha, tranqui` en ayudas/vacíos/confirmaciones; citar `wey, qué pedo` solo como ejemplo. Evita vulgaridad y deriva.
- `tú` imperativo + `nosotros` cooperativo sobre solo `tú`: `pide` + `te avisamos` suena a banda que acompaña, no a manual.
- Calor solo en puntos de dolor (error, espera, Java, paso 0) sobre reescritura total: menos riesgo, mismo efecto.
- Verificación con `grep` (usted, wey/pedo, click/forno) + `bun run build` sobre revisión manual sola: repetible en cada PR.

## Risks / Trade-offs

- Sobre-tijuanizar y sonar a personaje → Mitigación: 5-6 marcas, resto neutro claro.
- Excluir con masculinos (`compa, morro`) → Mitigación: default `banda, nick` neutros.
- Spanglish que confunde (`guacha tu raite`) → Mitigación: solo en ejemplos, instrucciones críticas con verbo literal.
- Ustedeo accidental que suena a regaño → Mitigación: grep de `usted, deberá, se recomienda` en verificación.

## Migration Plan

- Editar solo copy `.astro`, pasar `bun run build` en `www/`, correr greps de `tasks.md`, revisar `git diff --stat`.
- Rollback: revert del commit de copy.
