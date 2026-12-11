# Proposal

## Why

The server has no reason to come back on Mexican holidays: dates pass silently and loot has nowhere to live. Players asked for date-driven gifts that are useful in survival and worth keeping, collected in one social place instead of scattered claims.

## What Changes

- Add the Mexican event calendar as data, not code: every date below ships as a window (3–4 days so late logins still count) in `America/Tijuana`, each with a themed vanilla loot table (useful + referente a la fecha + conmemorativo con año en nombre/lore):
  - **Grandes (loot completo 1x):** 06 ene Reyes — pan/rosca (bread), pastel, pala hierro "Rosca 2026" (5–7 ene); 14 feb Amor — flores rojas, galletas, arco "Flechazo 2026" (13–15 feb); 30 abr Niño — escudo "Niño 2026", pastel, dulces/globos de lana (29 abr–1 may); 10 may Madres — flores, hoe hierro "Jardín 2026", bone meal (9–11 may); 15–16 sep Grito — espada hierro "Grito 2026" + 16 cohetes tricolor + banderas (14–17 sep); 31 oct–2 nov Muertos — pico "Ofrenda 2026" + pan de muerto (bread), cempasúchil (orange tulip/torchflower), veladora (candle/soul torch), huesos para perro, calabaza (31 oct–3 nov); 16–24 dic Posadas + 25 dic Navidad — hacha "Posada 2026" + galletas + gorro rojo (leather helmet) + arbolito (spruce sapling) (16–26 dic); 31 dic–1 ene Año Nuevo — pirotecnia (rockets + stars) + pastel + placa año (30 dic–2 ene).
  - **Chicas (broadcast + mini-detalle temático, siempre referente a la fecha):** 1 ene Año Nuevo (fuegos/brindis), 2–5 feb Constitución/Candelaria (libro+antorcha/tamales-bread), 24 feb Bandera (banner), 18 mar Petrolera (antorcha/linterna), 21 mar Juárez (libro), Semana Santa (movible: pan/peces), 1 may Trabajo (herramienta básica), 5 may Puebla (comida de batalla), 15 may Maestro (libro/manzana), jun Padre/Corpus (pesca/flores), 12 oct Raza/Pluricultural (flores/maíz-bread), 20 nov Revolución (montura/silla o carne), 12 dic Guadalupe (flores/velas).
- Add one survival-only event stack: a date scheduler (cron/calendar) that opens/closes each window, a spawn plaza chest that gives a per-player 1x copy (base útil + temático + 1 coleccionable por grande), a remote `/reclamo` fallback for players who cannot travel, a D+1 repesca chest for players who missed day one, and join + periodic broadcasts only inside the window.
- Add `/spawn` as a public alias to the spawn waypoint (same destination as the `Spawn`/`spawn` public waypoint, safe landing, Bedrock-usable). No show/boss layer in this change (explicitly discarded).
- Ship through the existing deploy pattern (pin in `.env` → fetch at deploy → version marker → world-safe rsync, `GAMEPLAY_PLUGINS=false` keeps creative clean) and verify boot on Paper 26.3.
- Out of scope: show layer (airdrops/bosses), economy, per-date minigames, creative instance.

## Capabilities

### New Capabilities

- `mx-event-calendar`: the full Mexican date list as windows in America/Tijuana with loot tables.
- `spawn-event-loot`: plaza chest + remote claim + D+1 repesca + broadcasts, 1x per player per event.
- `spawn-travel`: public spawn destination reachable via waypoint and `/spawn` alias.

### Modified Capabilities

- None — existing specs (`whitelist`, `whitelist-sqlite`, `www-site`, `www-whitelist`) are unaffected.

## Impact

- `server/scripts/deploy.sh` — new slug:VAR entries in `GAMEPLAY_PLUGIN_PAIRS` (scheduler + claim/chest plugin; exact slugs frozen at resolve time) plus rsync excludes via the existing gate.
- `.env.example` + `.env` — new version pins (`latest` where supported; `set -u` fails fast if missing).
- `server/plugins/` — new jars + `.version` markers (gitignored); no world data touched by deploy.
- Survival world — one small event plaza at world spawn (built in-game, protected, redecorated per date; creative untouched).
- Requires restart; Geyser/Floodgate path re-verified (chest GUI, waypoint navigate, chat broadcasts).
- Docs: `docs/PLAYER_ACCESS.md` (plaza + `/spawn` + `/reclamo` + calendar), `docs/RUNBOOK.md` (pins, windows table, rollback), www `/plugins` card.
