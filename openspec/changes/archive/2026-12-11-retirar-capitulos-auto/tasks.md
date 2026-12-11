# Tasks

## 1. Retiro en `prefill.py`

- [x] 1.1 Convertir la rama video de `resolve_chapters()` en error accionable hacia el `.csv` de Resolve (con link al spike) y actualizar `--help` de `--chapters`/`--about`, y verificar con `prefill.py <mp4> --write --chapters <video>` que falla con ese mensaje mientras `.txt` y `.edl`/`.csv` siguen generando el `.toml`.
- [x] 1.2 Retirar `about`/`trace-dir` VLM del flujo de capítulos (ya sin auto) sin romper otras llamadas, y verificar con `grep -n "about\|trace-dir" channel/scripts/prefill.py` que solo quedan como flags inertes/documentados y con `prefill.py --check` que la metadata sigue válida.

## 2. Retiro en TUI (`MetaGenForm`)

- [x] 2.1 Quitar `Automáticos del video` y el paso `about`, dejar `Desde export de Resolve (.edl/.csv)` primero + `Desde archivo .txt` + `Sin capítulos` con un solo Select activo, y verificar con `mise run channel:pick → Generar metadata` que no existe `auto` y las validaciones YT (límites/contadores) bloquean igual que antes.

## 3. Spike Diátaxis + docs del canal

- [x] 3.1 Crear `docs/spikes/capitulos-auto-2026-12.md` (Explanation: pasada única/puntaje suave/VLM 2 pasadas + hallazgos; How-to: cómo rehacerlo con comandos/thresholds/traza; Reference: archivos, `CHAPTERS_MIN_GAP`/`CHAPTERS_LANG`, `EDL.json`, `run.json`/`scores.json`/`vlm-*`) y verificar que el archivo existe, enlaza código y changes, y sigue el patrón de `landing-ttfb-2026-12.md`.
- [x] 3.2 Actualizar `channel/AGENTS.md` (CSV/Resolve primero, auto pausado + link al spike, qué acepta la TUI) y verificar que el texto describe el flujo real implementado tras el retiro.

## 4. Tests y aceptación

- [x] 4.1 Actualizar `channel/scripts/test_chapters.py`: la rama flujo-video aserta error accionable y la suite de detección pura queda marcada fuera del flujo como Reference del spike, y verificar con `python3 -m unittest channel.scripts.test_chapters -v` en verde.
- [x] 4.2 Aceptación end-to-end tras `importar-capitulos-resolve`: desde `mise run channel:pick → Generar metadata` solo resolve/txt/sin, el CSV real genera el `.toml` del ejemplo y verificar con `git status --porcelain` (sin videos/`.secrets`) y `grep` de imports stdlib que no hay dependencias nuevas.
