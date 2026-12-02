# Proposal

## Why

La sección de Mundos comprimida (`compress-worlds-section`) optimizó para el lector que ya sabe leerla, pero el QA con ojos de jugador nuevo no entiende a primera vista qué mundo es cuál (títulos derivados del backend), qué mide la gráfica (sin título visible) ni qué le pide el intro (párrafo denso), y la versión vive en un banner global lejos de cada mundo. La intención con que se muestra la información debe cambiar: de "resumen denso para iniciados" a "cada mundo se explica solo".

## What Changes

- **Títulos por modo**: cada grupo se titula por su modo de juego ("Mundo supervivencia", "Mundo creativo") en lugar del nombre derivado del backend. La resolución del título acepta rename en config y mapeo en código con fallback al título derivado actual; la fuente final se confirma contra el `SERVERS_JSON` de prod antes de aplicar.
- **Gráfica autoevidente**: la variante gráfica de `Trafico` lleva un título visible corto ("Gente adentro, hoy por hora") y unidad visible ("adentro") junto al N/M, que hoy solo existen para lectores de pantalla.
- **Intro escaneable**: el `.descripcion` denso se parte en líneas cortas de una idea cada una (whitelist por nick / dirección por Discord / Java y Bedrock entran igual), conservando cada palabra-clave exactamente una vez.
- **Versión por mundo**: cada grupo muestra su versión bajo el título ("Versión 1.21 · no actualices hasta el aviso"); el banner global ámbar se adelgaza a solo el aviso. El dato sale de `insignias[1]`, que hoy se parsea pero no se renderiza: sin cambios de config.
- **Tests**: `mundos.test.mjs` se actualiza al nuevo reparto de texto (cuentas de `whitelist`/`nick`/`1.21`/`/register`, tope por línea en vez de por párrafo, aserción del caption de la gráfica).

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `www-site`: la sección de mundos cambia de intención observable: títulos por modo, gráfica con título visible, intro en líneas escaneables y versión por grupo en lugar de banner global.

> Nota de orden: `flatten-server-address-rows`, `add-presence-traffic-indicator` y `compress-worlds-section` siguen sin archivar; este delta toma como base el comportamiento implementado hoy (como hizo `compress-worlds-section`). Si alguno se modifica antes de aplicar este change, hay que reconciliar.

## Impact

- **Componentes**: `www/src/components/ServerGrid.astro` (títulos, versión por grupo, intro), `www/src/components/Trafico.astro` (título visible en variante gráfica).
- **Datos**: `SERVERS_JSON` de prod puede necesitar rename de `name` (decisión en design; sin cambios de esquema).
- **Tests**: `www/test/mundos.test.mjs` (reparto de texto y nuevas aserciones).
- **No toca**: sondeo de presencia, pings, donaciones, whitelist backend, tokens visuales, resto del landing.
