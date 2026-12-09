# Design: channel-chapters-language

## Context

Ver `proposal.md` — Why. Estado: `vlm_titles` en `channel/scripts/chapters.py` lleva el español hardcodeado en ambos prompts (p1: "máximo 8 palabras, en español"; p2: "todo en español, sin inglés, máximo 6 palabras"). La corrida real tituló en inglés con el mismo prompt: el idioma no puede quedar a la suerte del modelo. Restricciones: env vars como resto de config (`CHAPTERS_VLM_URL`, `CHAPTERS_VLM_MODEL`, `CHAPTERS_MIN_GAP`), stdlib, traza existente.

## Goals / Non-Goals

**Goals:**
- `CHAPTERS_LANG` (default `es`) con perfiles cerrados `es`/`en`; ambas fases del VLM en ese idioma.
- Fallback seguro a `es` + aviso, nunca error fatal.
- Traza anota `lang`.

**Non-Goals:**
- Detección automática de idioma ni traducción de títulos existentes.
- Más idiomas por ahora (solo `es`/`en`); agregar uno después es solo un perfil más.
- Cambiar detección, autobalance, TUI, templates o `.toml`.

## Decisions

- **Perfiles cerrados en código, no plantillas en disco**: dos dicts (`es`, `en`) con instrucciones de idioma, tope de palabras y regla anti-mezcla. Alternativa archivos `copy/templates/lang/*.md` descartada: son dos párrafos, no merecen I/O ni herencia.
- **Misma instrucción en p1 y p2**: describir y titular respetan el idioma; si p1 sale en otro idioma, p2 lo traduce al titular (el prompt de titulado lo exige explícito). Alternativa validar idioma de p1 y reintentar descartada: costo y complejidad fuera del 80/20; la fase 2 ya normaliza.
- **Fallback `es` + aviso a stderr (no fatal)**: una corrida nunca debe morir por un typo en env; el aviso queda también en `run.json`. Alternativa fallar duro descartada: rompe corridas nocturnas por un typo.
- **Sin flag CLI**: env var como el resto de config del canal (`CHAPTERS_*`); la TUI no necesita un selector más.

## Risks / Trade-offs

- [El modelo ignora el idioma igual que antes] → mitigación: instrucción en ambas fases + tope explícito; si persiste, la traza lo evidencia (`vlm-response.txt` vs `lang`) y el `--check`+nvim siguen como red. No hay garantía con modelos chicos, solo inclinación fuerte.
- [`en` sin probar en corrida real] → el perfil existe pero la validación formal es con `es`; `en` se valida cuando se necesite (una corrida de prueba basta).

## Migration Plan

1. Agregar `lang_profile()` + cablear a p1/p2 y traza; documentar `CHAPTERS_LANG` en `.env.example`.
2. Re-correr `--dump-scores`-level (sin VLM): verificar que sin backend el idioma no afecta nada.
3. Rollback: borrar perfilado, volver a strings fijos.
