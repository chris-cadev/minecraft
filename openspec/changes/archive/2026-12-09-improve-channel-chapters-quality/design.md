# Design: improve-channel-chapters-quality

## Context

Ver `proposal.md` — Why. Estado: `channel-video-chapters` implementado (no archivado): `chapters.py` detecta fronteras con difusa y titula con VLM; prompt actual pide "titula cada imagen en español casual, ≤6 palabras". La corrida real mostró títulos desiguales. Esta iteración no cambia arquitectura ni CLI, solo el objetivo de calidad y el prompt.

## Goals / Non-Goals

**Goals:**
- Títulos que narren, describan y rankeen (estrategia SEO de tags existente).
- Evaluación repetible contra beats narrativos de referencia.

**Non-Goals:**
- Cambiar detección, autobalance, CLI o flujo `.toml`.
- Re-entrenar nada; solo prompt + criterios.

## Decisions

- **Prompt como miniatura de texto**: "titula como si fuera el texto de una miniatura: que se entienda qué pasa, que den ganas de clickear, que matchee lo que alguien buscaría en YouTube en español". SIN ejemplos bueno/malo: probado que el VLM chico (qwen3-vl-2b) los copia literales en vez de titular. Restricciones que sí funcionaron: todo en español, ≤6 palabras, cada título distinto. Alternativa mantener prompt descriptivo descartada: es lo que produjo el relleno.
- **Voz en primera persona (intento fallido, documentado)**: se probaron 4 variantes de prompt (detallado, con traducción forzada, mínimo). El modelo no adopta la primera persona de forma consistente: ignora la regla de voz igual que ignoraba el idioma en lote grande. Conclusión: es límite del modelo, no del prompt. El camino real es otro modelo con mejor instruction-following (fuera de este change) o corrección en nvim (flujo existente). No seguir iterando prompts: rendimientos decrecientes comprobados.
- **Beats de referencia versionados**: los capítulos manuales de Capturando Vacas quedan como `channel/scripts/chapters-beats-reference.json` (o doc) para comparar cobertura en cada ajuste. Alternativa evaluar a ojo descartada: no es repetible.
- **Sin métrica automática de similitud semántica**: la comparación es manual asistida (script imprime lado a lado auto vs referencia). Alternativa embeddings descartada: dependencia y complejidad fuera del 80/20.
- **Cobertura por swap, no por relleno**: huecos ≥2.5×objetivo reciben su mejor pico real y sale el aceptado más débil que no reabra huecos (una pasada, sin bucles). Alternativa punto medio equidistante descartada: inventa fronteras donde no hay señal, contra el requirement narrativo.
- **La redondez sale de la spec como criterio**: queda solo como propiedad emergente (picos a segundo nativo), sin requirement propio. La guarda de no-mover se mantiene dentro del requirement narrativo.

## Risks / Trade-offs

- [VLM ignora ejemplos y sigue genérico] → bajar temperatura / max_tokens y re-correr solo titulado (`--from-txt` + re-titular); costo de iterar es una llamada.
- [Beats ambiguos (qué cuenta como "terreno")] → la referencia lista beats aceptables por capítulo manual; cobertura = beat mencionado en ±1 capítulo.

## Migration Plan

1. Cambiar prompt en `chapters.py`, agregar referencia de beats.
2. Re-correr titulado sobre Capturando Vacas (sin re-detectar: `--from-txt` de la corrida anterior) y comparar.
3. Rollback: revertir prompt; nada más cambia.
