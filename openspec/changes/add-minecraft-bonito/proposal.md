# Proposal

## Why

Los jugadores de Java quieren un Minecraft que se vea bonito sin romper nada, pero la guía actual solo cubre entrar con el launcher oficial o gratis. Hay una instancia Prism 26.3 ya probada (Fabric + Sodium/Iris + Distant Horizons + Faithful 32x) que se puede compartir como descarga opcional, fuera del flujo crítico de entrar.

## What Changes

- Nueva página pública `/bonito` (Astro) fuera del flujo Tutorial: qué es, para quién (solo Java), descarga, importar en Prism en 3 pasos, activar shader, créditos y aviso de opcional.
- Teaser mínimo hacia `/bonito`: un link contextual en Tutorial Paso 1 + tarjeta pequeña estilo `PluginsTeaser`, sin sección grande ni pasos extra obligatorios.
- Instancia Prism 26.3 exportada como `.zip` publicada en GitHub Release (no en el repo): limpia de LAN (`192.168.100.4`, `LAN SMP/CMP`), sin `Distant_Horizons_server_data/LAN*`, logs, cache, crash-reports ni screenshots personales; con `servers.dat` ya con `Otro Server · Supervivencia` (`stallion-hard.tun.ply.gg:25565`) y `Otro Server · Creativo` (`stallion-weeks.tun.ply.gg:25565`).
- Actualizar textos que dicen `ahora 1.21` a `26.3` donde apliquen (Tutorial resumen, Paso 1, EntradaRapida, Hero, RulesFaq), porque el server ya va en 26.3.
- La página `/bonito` lee direcciones del mismo `SERVERS_JSON` en runtime donde sea visible, para no desfasarse si Playit cambia; el `servers.dat` del .zip es una foto del momento.

## Capabilities

### New Capabilities

- `www-bonito`: página opcional de Minecraft bonito para Java con descarga Prism, guía de importación, créditos de mods/shaders y aviso de sin-soporte. Dueña de los requisitos de contenido, descarga externa, higiene del .zip y no-interferencia con el flujo crítico.

### Modified Capabilities

- `www-site`: actualizar referencias de versión `ahora 1.21` a `26.3` y agregar el link contextual hacia `/bonito` sin romper paridad visual, navegación ni presupuesto de media (el .zip no se commitea, sigue el tope de 6 MB).

## Impact

- `www/src/pages/bonito.astro` (nueva), `www/src/components/BonitoTeaser.astro` (nuevo), toques mínimos en `Tutorial.astro`, `EntradaRapida.astro`, `Hero.astro`, `RulesFaq.astro` (solo texto versión + link).
- `www/public/` no crece (el .zip vive en GitHub Release, link externo con tipo y peso).
- Docs de export: checklist de limpieza de Prism + `servers.dat` con nombres `Otro Server · ...`.
- Sin cambios a whitelist, auth, donaciones ni sondeo de presencia.
