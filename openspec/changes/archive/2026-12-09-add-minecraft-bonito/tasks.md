# Tasks

## 1. Export limpio de la instancia 26.3

- [x] 1.1 Copiar instancia 26.3 a carpeta de export y curar `servers.dat` a `Otro Server · Supervivencia` (`stallion-hard.tun.ply.gg:25565`) y `Otro Server · Creativo` (`stallion-weeks.tun.ply.gg:25565`), verificar con `strings servers.dat` que no quede `192.168` ni `LAN`
- [x] 1.2 Borrar en la copia `Distant_Horizons_server_data/LAN*`, `logs/`, `cache/`, `crash-reports/`, `screenshots/`, `usercache.json` y verificar con `ls` y `du -sh` el contenido final
- [x] 1.3 Crear `www/scripts/bonito-release.sh` que arme la copia limpia, verifique higiene (sin `192.168` ni `LAN`, sin logs/cache/screenshots) y publique con `gh release create` versionado, verificando con `--help` y `--dry-run` que imprime URL, peso y SHA256 sin subir nada
- [x] 1.4 Agregar `mise` task `bonito:release` en `mise.toml` que llame al script con la instancia y tag como parámetros, verificar con `mise tasks ls` y `mise run bonito:release -- --help`
- [x] 1.5 Publicar el release con `mise run bonito:release -- --tag otro-server-bonito-26.3-v1` y anotar URL final, peso real y SHA256 para la página, verificar descarga pública del asset

## 2. Página `/bonito`

- [x] 2.1 Crear `www/src/pages/bonito.astro` clonando estructura de `plugins.astro` (portada, secciones, aviso, `guias.css`, skip-link, Header/Footer) y verificar que renderiza título, back-link a `/` y secciones vacías
- [x] 2.2 Agregar bloques de contenido: para quién, requisitos (Prism + Java auto + 26.3), descarga con tipo y peso, importar en 3 pasos, activar shader y fallback, verificar lectura completa sin JS roto
- [x] 2.3 Leer direcciones visibles desde `SERVERS_JSON` con `loadServidores()` igual que `ServerGrid` y pintarlas junto al botón de descarga, verificar cambiando el env local que la página refleja las nuevas sin tocar código
- [x] 2.4 Agregar sección de créditos (Sodium, Iris, Distant Horizons, Lithium, FerriteCore, EntityCulling, ETF/EMF, Faithful 32x, FreshAnimations, BSL, Complementary, MakeUp, Sildur's) + aviso opcional sin-soporte, verificar que cada item nombra autor y licencia permite redistribuir

## 3. Teaser mínimo y versión 26.3

- [x] 3.1 Agregar aside de una línea en `Tutorial.astro` Paso 1 (`¿Java y quieres que se vea bonito?`) enlazando a `/bonito` y verificar que Paso 0-4 se completa sin visitar `/bonito`
- [x] 3.2 Agregar tarjeta pequeña tras `PluginsTeaser` en `index.astro` (`BonitoTeaser`) con link a `/bonito`, verificar en 390px y desktop que no empuja el flujo ni rompe paridad visual
- [x] 3.3 Actualizar textos `ahora 1.21` a `26.3` en Tutorial resumen, Paso 1, `EntradaRapida.astro`, `Hero.astro` y `RulesFaq.astro`, verificar con `grep -rn "1\.21" www/src` que no queden restos de versión vieja
- [x] 3.4 Verificar presupuesto de media: correr `du -sh www/public/videos/*` y confirmar total bajo 6 MB y que ningún `.zip` quedó bajo `www/public/`

## 4. Verificación integrada

- [x] 4.1 Importar el `.zip` del Release en un Prism limpio, verificar que Multijugador muestra los dos `Otro Server · ...` y entra al server 26.3 con doble clic
- [x] 4.2 Correr `bun run check` / build de `www` y abrir `/`, `/bonito`, `/ayuda` en 200, verificar navegación, copy buttons y que un fallo de ping nunca rompe la página
