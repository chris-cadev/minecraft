# Design

## Context

See proposal.md (Why). Current state observed in `www/test/harness.mjs`: `abrir()` always builds (`npm run build` unless `UI_SKIP_BUILD`), always serves `astro preview` on `:4399` (`UI_PORT`), always navigates to `http://localhost:${PUERTO}/`; `cerrar()` kills preview only if it started it. Suites import `./harness.mjs` directly; `package.json` chains `test:ui` = lightbox then video with `UI_SKIP_BUILD=1`.

## Goals / Non-Goals

**Goals:**

- Dirigir las suites existentes a local o prod con una sola variable, sin duplicar suites.
- Renombrar a vocabulario de la industria sin cambiar el API que las suites usan.

**Non-Goals:**

- No nuevas suites ni nuevos casos (solo el cableado); no tocar `src/`; no cambiar el runner unitario (`npm test`).

## Decisions

- **`E2E_BASE_URL` (default: preview local).** Rationale: una sola perilla en `www/.env`, coherente con `UI_PORT`/`UI_SKIP_BUILD`/`CHROME_NODE` que ya gobiernan el arnés por entorno. Alternativa (flag `--prod` por suite) rechazada: duplica parsing en cada suite.
- **Detección de modo por host, no por string exacto.** `new URL(E2E_BASE_URL).hostname` en `localhost|127.0.0.1|::1` (o vacío) → modo local (build+preview); cualquier otro host → modo prod (sin build, sin preview, `Page.navigate` a la base). Rationale: tolera `http://localhost:4321` de un `dev` manual y futuros puertos sin hardcodear la URL de prod en el arnés (la URL vive en el `.env`, no en el código).
- **Rename a `fixtures.mjs` (sin `harness` en ningún identificador).** Rationale: término Playwright/pytest/JUnit; el repo ya trae `playwright` en devDependencies. Alternativas (`rig`, `testbed`, `driver`) descartadas por menos estándar o colisiones. El API (`abrir/cerrar/ev/clic/tecla/ok/resumen`) no cambia para minimizar el diff en las suites.
- **`cerrar()` solo libera lo que abrió.** En modo prod no hay preview propio: no matar nada por puerto (el `ss`/group-kill actual solo corre si `rec.preview` existe — se mantiene ese guard).
- **Regla prod = solo lectura por defecto.** Rationale: el arnés no distingue efectos; cada suite con escrituras (whitelist POST, admin, webhook) chequea el modo y se salta con mensaje, salvo que implemente limpieza (patrón del smoke `applier:smoke`: crear → verificar → borrar). El arnés expone el modo (`ent.esProd` o similar) para que la suite decida.

## Risks / Trade-offs

- [Risk] Suite olvidada escribe en prod (fila de whitelist huérfana) → Mitigation: convención + review; el modo prod se activa solo con la var explícita, nunca por defecto.
- [Risk] Falsos verdes por caché del edge en prod → Mitigation: documentar que prod evalúa comportamiento observable con caché real (es la gracia), y que el pin de versiones se verifica contra el deploy, no contra el build local.
- [Risk] `E2E_BASE_URL` con typo (host mal escrito) hace fallar todo como "prod" → Mitigation: validar la URL al arrancar y fallar rápido nombrando la variable.
- [Risk] Chromium requerido también para prod (solo hay Chromium en el taller) → Mitigation: sin cambio, ya es requisito (`CHROME_NODE`).

## Migration Plan

1. Renombrar archivo + imports + docs (sin cambio de comportamiento; `npm run test:ui` debe pasar igual).
2. Añadir `E2E_BASE_URL` al arnés + script `test:ui:prod` + docs (`.env.example`, README).
3. Añadir el guard de escritura a las suites que lo necesiten (hoy: ninguna escribe salvo futuros casos; las UI actuales son lectura).
4. Verificar: `npm run test:ui` (local, igual que antes) y `npm run test:ui:prod` contra staging/prod.
5. Rollback: borrar la var = comportamiento anterior exacto; el rename se revierte con un `git mv`.
