# Proposal

## Why

El QA revisó el landing con ojos de jugador nuevo y encontró 9 fricciones: el happy path mezcla el caso oficial con no-premium/Java/errores (el lector no sabe qué es "su" camino), la pregunta "¿Cómo te aviso?" se leyó en pasado, el Paso 2 duplica el formulario con un botón que sobra, los pasos 3 y 4 comprimen las capturas a media columna, la tecla T no se distingue del código, dos copies mencionan dinero ("Opción sin dinero", "¿No puedes comprarlo ahora?"), el teaser dice "Extras entre amigos" en vez de plugins y `/trade` se parte en dos renglones, y la marca dice "Nuestra guía Minecraft" cuando debe decir "Otro Server de Minecraft".

## What Changes

- **Landing = solo happy path oficial**: el Paso 1 queda con el launcher oficial; los bloques "Si no lo compraste", "¿Y Java?" y los links a launchers salen del landing y se mudan a la página `/ayuda` (una sola página secundaria, con anchors directos).
- **Nueva página `/ayuda`**: una sola página con `#launchers-gratis` (no-premium + MCOL/FreeSM/Millida), `#java` (Temurin solo-si-pide) y `#errores` (3D whitelist + nick + versión + timeout 60s). El landing enlaza a cada anchor desde el Paso 1 y el Paso 3C.
- **Paso 3 sin 3D**: el Paso 3 queda 3A→3B→3C lineal y termina con link chico a `/ayuda#errores`. El contenido de errores no se pierde, se muda.
- **Paso 2 sin duplicado**: se quitan el texto intro redundante y el botón "Ir a pedir acceso" (el form ya está embebido en el paso); queda `tldr` + form + `figcaption` corto.
- **Label del formulario**: `¿Cómo te aviso?` → `¿Dónde te contacto?` (presente, cabe en floating label). Se actualiza ayuda y descripciones que heredan la confusión (`WhitelistForm`, Paso 2).
- **Pasos 3 y 4 apilados**: los `camino` de Paso 3 y Paso 4 pasan a una sola columna full-width para que cada captura se vea al máximo ancho sin perder aspecto.
- **Tecla vs código**: la `T` pasa de `<strong>` a `<kbd>` con estilo propio en `guias.css`; `/register` y `/login` siguen en `<code>`. Auditoría de `T` en Tutorial y FAQ.
- **Sin mención socioeconómica**: kicker `Opción sin dinero` → `Conseguir el juego`; h2 `¿No puedes comprarlo ahora? Usa un launcher gratis` → `¿Aún no tienes Minecraft? Entra con un launcher gratuito`.
- **Plugins**: kicker `Extras entre amigos` → `Plugins del servidor`; el item de `/trade` queda en una sola línea (nowrap en el `code` o recorte del texto).
- **Rebrand**: `Nuestra guía Minecraft` → `Otro Server de Minecraft` en header, titles/descriptions, hero, teasers, página de plugins y footer, más barrido de "nuestros mundos / nuestra guía" relacionados.

## Capabilities

### New Capabilities

- `www-ayuda`: página secundaria única que concentra los side paths (launchers alternativos, Java solo-si-pide, errores de entrada) con anchors enlazables desde el landing.

### Modified Capabilities

- `www-site`: el landing y el tutorial quedan en happy path oficial; layout apilado de Pasos 3 y 4; estilo `kbd`; copies de launchers y plugins; rebrand de marca y títulos.
- `www-whitelist`: label y ayuda del campo de contacto en presente (`¿Dónde te contacto?`) y descripciones que lo citan.

## Impact

- **Componentes**: `www/src/components/Tutorial.astro`, `WhitelistFormCard.astro`, `WhitelistForm.astro`, `LaunchersLibres.astro` (se muda de `index` a `/ayuda`), `PluginsTeaser.astro`, `Hero.astro`, `Header.astro`, `Footer.astro`, `RulesFaq.astro`, `ServerGrid.astro` (nota de conexión), `EntradaRapida.astro` (recordatorio de comandos).
- **Páginas**: `www/src/pages/index.astro` (sale `LaunchersLibres` del landing), nueva `www/src/pages/ayuda.astro`.
- **Estilos**: `www/src/styles/guias.css` (layout apilado Pasos 3/4, `kbd`, nowrap de `/trade`).
- **Anclas**: se conserva `#launchers-gratis`; nuevas `#java` y `#errores` en `/ayuda`. Links del landing apuntan a `/ayuda#…`.
- **No toca**: SQLite/whitelist backend, presence/pings, donaciones, analytics, tokens visuales.
