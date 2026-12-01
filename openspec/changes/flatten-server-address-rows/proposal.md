# Proposal

## Why

El listado de mundos esconde la mitad de su información detrás de unas pestañas y la repite entera más abajo. Medido en `mc.chrislabs.net` (2026-12-01): 4 filas en `#servidores` (2 visibles, 2 ocultas tras un clic) y **las mismas 4 direcciones otra vez** en `#entrada-rapida` → 8 filas escaneables para 2 mundos, sin poder comparar Supervivencia con Creativo de un vistazo. Y como el título cuenta filas de transporte, la portada afirma `Tenemos 4 mundos entre amigos` mientras su propia descripción dice "Supervivencia y un creativo chico".

## What Changes

- **Fuera las pestañas**: las 4 direcciones quedan visibles a la vez, agrupadas por mundo mediante proximidad y región común (encabezado `h3` por mundo + separación sutil), sin ningún control que oculte contenido.
- **Un badge por dirección** (Java y Bedrock del mismo mundo pueden divergir: Bedrock por NetherNet responde sin conteo), con la regla explícita de que una entrada sin dirección visible ("IP por mensaje privado") **no** pinta badge.
- El widget de actividad (`Trafico`, del change `add-presence-traffic-indicator`) se monta **una vez por mundo** en la línea del encabezado, no por dirección: describe el patrón del mundo, no el endpoint.
- **Una sola sección**: `#entrada-rapida` se elimina como sección duplicada. Su contenido único (versión anunciada + recordatorio `/register` / `/login`) se fusiona dentro del listado de mundos — la sección que trae las gráficas de actividad — y la lista de direcciones deja de aparecer dos veces. El id `entrada-rapida` queda como alias en el bloque fusionado para que un enlace ya compartido fuera del sitio no caiga al vacío (hoy nada interno lo enlaza; verificado).
- **Reemplazo explícito de un requisito pendiente**: `reframe-landing-for-players` (13/13, sin archivar) establece en `www-scannability` el requisito *Entrada directa para quien ya tiene acceso*, que pide un bloque compacto `Entrada rápida` con direcciones copiables. Este change lo sustituye: la tarea directa sigue existiendo (versión + `/register` + direcciones, sin leer la guía) pero en **un** lugar. El escenario *Nadie pierde contenido* de ese mismo requisito no se ve afectado: `entrada-rapida` no está entre las secciones que ese escenario exige conservar.
- El conteo del título pasa a contar **mundos** (backends agrupados), no entradas de transporte.
- **Desviación documentada del diseño de referencia**: el patrón "compact tab" de `index.html` se reemplaza a propósito en esta sección (la paridad visual sigue aplicando al resto del sistema de diseño, tokens y tipografía).
- Sin cambios de anclas ni ids (`#servidores`, `#entrada-rapida`), sin cambios en `SERVERS_JSON`, en la presencia ni en la base de datos.

## Capabilities

### New Capabilities

- Ninguna: todo lo que cambia es render del landing público, que ya pertenece a `www-site`.

### Modified Capabilities

- `www-site`:
  - REMOVED `Server list with reference card design` → el patrón de pestañas se retira a propósito (desviación del diseño de referencia documentada).
  - ADDED `Server list grouped by world` → lista plana agrupada por proximidad, todo visible sin interacción, jerarquía de encabezados, empty-state y 390px.
  - ADDED `Badge de estado por dirección` → un badge por fila de transporte y ningún badge cuando no hay dirección que probar (regresión latente del change ya desplegado).
  - ADDED `Activity summary once per world` → la banda de actividad vive en el encabezado del mundo, no por fila.
  - ADDED `Heading counts worlds not addresses` → el titular cuenta backends agrupados, no filas.
  - ADDED `Connection details live in one section` → cada dirección aparece una sola vez; `#entrada-rapida` pasa a alias del bloque fusionado.

## Impact

- **Componentes**: `www/src/components/ServerGrid.astro` (markup, CSS, título, y absorbe versión + `/register`), `www/src/pages/index.astro` (quita el import y el montaje de `EntradaRapida`, corrige el conteo del título), `www/src/components/EntradaRapida.astro` (se elimina; su copy se traslada), `www/test/` (su empty-state desaparece con él). `Trafico.astro` no cambia de código: sigue montándose una vez por mundo.
- **Pruebas**: nuevo caso de estructura del listado en `www/test/` (4 filas visibles sin clic, agrupación por mundo, badge ausente sin host, sin `overflow-x` a 390px, y el HTML del servidor vale sin JS); la suite UI existente (lightbox, directo, presencia) sigue.
- **Docs**: `www/README.md` (sección Servidores: la descripción del patrón de tarjetas) y `docs/PLAYER_ACCESS.md` si menciona las pestañas.
- **Coordinación con changes sin archivar**:
  - `add-umami-events-tracking` (activo, **sin implementar**) especifica en `www-analytics-events` el requisito *Server list interactions without leaking addresses*, con el escenario *Mundo tab switch tracked* que emite el evento `server-tab` al cambiar de pestaña. **Sin pestañas ese evento no existe**: hay que sustituirlo por el de interacción que sobreviva (`server-copiar`, ya cubierto) y decidir si se quiere una señal de scroll/`mundo-desplegado`. Este change no edita los artifacts de otro change: lo deja como tarea de coordinación.
  - `reframe-landing-for-players` (13/13, pendiente de archivar) define en `www-scannability` el requisito *Entrada directa*, que hoy exige un bloque `Entrada rápida` propio con direcciones copiables. **Este change lo sustituye.** Orden: ese change se archiva primero (para que `www-scannability` exista en `openspec/specs/`) y entonces se le aplica un delta que reemplace ese requisito por la versión fusionada; mientras esté pendiente, la sustitución queda documentada aquí y en design.md, sin tocar sus artifacts a espaldas de su autoría.
  - `add-presence-traffic-indicator` (24/25, ya desplegado, sin archivar) modifica `Live server status on cards`. Este delta **no** re-modifica ese requisito: asume su texto post-archivo (badge desde la última muestra) y solo añade requisitos encima.
