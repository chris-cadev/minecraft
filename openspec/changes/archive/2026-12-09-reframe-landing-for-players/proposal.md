# Proposal

## Why

La landing está escrita como si el visitante no supiera jugar Minecraft ("Empezar el tutorial" como botón primario, "desde cero", "no necesitas saber de videojuegos"), pero esperamos amigos que ya juegan y solo necesitan saber cómo entrar a **nuestros** mundos: versión, acceso y dirección. El enmarcado actual desincentiva a ese público y compite con la acción real del sitio, que es `Pedir acceso`.

## What Changes

- **Hero**: jerarquía de botones cambiada — `Pedir acceso` pasa a primario; el enlace a la guía baja a botón secundario con nuevo texto (familia `Ver cómo entrar`), eliminando `Empezar el tutorial`.
- **Hero H1 y subtítulo**: salir del marco "te enseñamos a jugar" hacia "así te entras a nuestros mundos"; se quitan `desde cero` y `No necesitas saber de videojuegos` del copy visible del Hero.
- **Tutorial (sección `#paso1`)**: kicker `Desde cero` → familia `Cómo entrar`; `h2` `Jugar Minecraft con amigos, desde cero` → familia `Entrar a nuestros mundos, paso a paso`. Los pasos, contenido y media NO cambian: esto es reencuadre de encabezados, no edición del tutorial.
- **Nombre consistente de la guía**: la palabra visible `tutorial` se renombra a `guía`/`pasos` en Hero (subtítulo si aplica), `LaunchersLibres.astro` ("sigue el tutorial") y `RulesFaq.astro` ("¿Se suben fotos al tutorial?").
- **Enlaces que apuntan a la guía**: `Header.astro` `Empezar` → `Cómo entrar`; `Footer.astro` `Ayuda` → `Cómo entrar`; `support.astro` `Guía paso a paso` (2 ocurrencias) → `Cómo entrar paso a paso`; `404.astro` `Cómo empezar` → `Cómo entrar`.
- **Sin cambios de anclas ni ids**: `#empezar`, `#paso1` y `href` se conservan para no romper enlaces ya compartidos fuera del sitio (solo cambia el texto visible).
- **Densidad sin perder secciones** (principios NN/g de scaneabilidad: scent de información, F-pattern/layer-cake, disclosure progresiva, chunking): la landing se reorganiza en 3 niveles de lectura — escaneo (Hero recortado), resumen (3 pasos + datos) y detalle (guía, FAQ en `<details>`) — sin eliminar ni mover funcionalidad.
- **Nueva sección compacta `Entrada rápida`** tras Servidores: versión + direcciones copiables + recordatorio `/register` para el amigo que ya está en la whitelist, sin obligarlo a leer la guía (Hick: tarea directa, cero decisiones).
- **Navegación de saltos** al inicio de la guía (Paso 0–4 · Normas · FAQ) para el patrón layer-cake (ojos que solo leen encabezados).
- **Headings y labels front-loadeados**: etiquetas que empiezan por la palabra informativa (`Entrar`, `Acceso`) en lugar de genéricas (`Empezar`, `Ayuda`); el `<title>`/description de `index.astro` sigue la misma regla.
- **Coordinación de analytics**: `add-umami-events-tracking` (aún sin implementar) nombra el evento `hero-empezar-tutorial`; su tabla de eventos se alinea al nuevo label antes de implementarse.

## Capabilities

### New Capabilities

- `www-wording`: voz, terminología y microcopy del sitio público. (Nota: `improve-wording-microcopy` define hoy el mismo capability como delta sin archivar; este cambio añade requisitos con nombres distintos y sin solaparse, y su ejecución asume archivar los cambios de tono/wording completos primero — ver design.md.)
- `www-scannability`: organización del contenido de las páginas públicas en niveles de lectura para visitantes que escanean (no leen), con disclosure progresiva y datos de acceso directo; define estructura y densidad, no estilo visual.

### Modified Capabilities

<!-- Ninguna: los requisitos existentes en openspec/specs/ (www-site, whitelist, etc.) son de comportamiento y no cambian; el copy de referencia ya fue modificado por cambios previos de wording. -->

## Impact

- **Componentes**: `www/src/components/Hero.astro`, `Tutorial.astro`, `LaunchersLibres.astro`, `RulesFaq.astro`, `Header.astro`, `Footer.astro`; nuevo `www/src/components/EntradaRapida.astro`.
- **Páginas**: `www/src/pages/support.astro`, `www/src/pages/404.astro`, `www/src/pages/index.astro` (orden + `<title>`/description).
- **Artefactos de otro change**: tabla de eventos y tareas de `openspec/changes/add-umami-events-tracking/` (nombre del evento del CTA del Hero y embudo `tutorial → …`).
- **Tests**: sin dependencias de copy detectadas en `www/test/` (el test de lightbox cuenta capturas, no texto); verificación con `npm run build` en `www/`.
- **No toca**: contenido de los pasos del tutorial, anclas/ids, formulario de whitelist, estilos ni tokens.
