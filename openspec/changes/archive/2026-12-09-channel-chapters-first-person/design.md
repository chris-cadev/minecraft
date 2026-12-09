# Design: channel-chapters-first-person

## Context

Ver `proposal.md` — Why. Estado: el prompt p2 de `chapters.py` pide "miniatura de YouTube: que se entienda, que den ganas de clickear y que matchee búsquedas", sin fijar persona gramatical. Resultado: mezcla de infinitivos, sustantivos y calcos. Los manuales del canal usan primera persona del presente y esa es la voz a sistematizar.

## Goals / Non-Goals

**Goals:**
- Persona fija: primera persona del presente, verbo de acción al inicio.
- Legible y certero sobre la acción; cero clickbait (sin ganchos, sin paréntesis de promesa, sin imperativos al espectador, sin infinitivos sueltos).
- SEO intacto: las keywords van dentro de la frase igual.

**Non-Goals:**
- Cambiar detección, autobalance, idioma, traza, TUI, templates o `.toml`.
- Probar otros modelos o idiomas para esta voz (se valida con qwen3-vl-2b + `es`).

## Decisions

- **Primera persona del presente, no infinitivo**: el infinitivo matchea búsquedas `cómo...` pero narra como instructivo; la primera persona narra la partida como los manuales (`Reviso`, `Cruzo`, `Encierro`) y las keywords entran igual. Alternativa infinitivo descartada: suena a manual, no a gameplay.
- **Verbo de acción al inicio**: fija la estructura contra sustantivos vagos (`Vista del paisaje...`). Alternativa libre descartada: es lo que produjo los títulos nominales actuales.
- **Prohibiciones explícitas en el prompt** (imperativos, infinitivos sueltos, ganchos, paréntesis): los modelos chicos necesitan la negación por escrito; la instrucción positiva sola no bastó (evidencia: corridas previas). Alternativa post-filtro con regex descartada: frágil ante conjugaciones y no enseña nada.
- **Sin ejemplos bueno/malo**: probado que qwen3-vl-2b los copia literales. La voz se fija con regla gramatical ("primera persona del presente"), no con ejemplos.
- **Validación por re-titulado (`--retitle`) sobre Capturando Vacas**: compara contra beats manuales + checklist (0 imperativos, 0 infinitivos sueltos, 0 clickbait).

## Risks / Trade-offs

- [El modelo ignora la persona igual que ignoró el idioma] → mitigación: la traza lo evidencia (`vlm-response.txt` vs prompt); fallback nvim ya existe. Si falla sistemáticamente, el siguiente paso sería cambiar de modelo, fuera de este change.
- [Primera persona + tope de 6 palabras aprieta] → se mantiene el tope (legibilidad en barra fina); si un título necesita 7 palabras para ser certero, se prefiere certeza (documentado en el prompt como "idealmente 6").

## Migration Plan

1. Reescribir solo el texto de p2 en `chapters.py` (+ `lang_profile` si la redacción difiere por idioma: `es` → primera persona; `en` → first person, mismo criterio).
2. Re-titular Capturando Vacas con `--retitle` y comparar contra manuales + checklist.
3. Rollback: revert de dos strings, sin nada más tocado.
