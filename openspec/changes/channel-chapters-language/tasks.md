# Tasks: channel-chapters-language

## 1. Perfil de idioma por env

- [x] 1.1 `CHAPTERS_LANG` (default `es`): perfiles `es`/`en` con instrucciones, tope de palabras y anti-mezcla; fallback a `es` + aviso si no soportado
- [x] 1.2 Cablear perfil a p1 (describir) y p2 (titular); anotar `lang` en `run.json` y `vlm-request.json`
- [x] 1.3 Documentar `CHAPTERS_LANG` en `.env.example` junto al resto de `CHAPTERS_*`

## 2. Verificación

- [x] 2.1 Re-correr titulado con `es` explícito y verificar español + traza con `lang`; `openspec validate`
- [x] 2.2 Sin backend: marcadores igual que antes; valor inválido (`fr`) → fallback `es` + aviso sin romper la corrida
