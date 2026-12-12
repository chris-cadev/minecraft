# Tasks

## 1. Gates de compatibilidad (chequeo previo, sin tocar prod)

- [ ] 1.1 Confirmar Paper 26.4 en canal STABLE en `https://fill.papermc.io` (o decidir explícitamente un `PAPER_BUILD` numérico de canal no-STABLE según design D1) y registrar el build elegido; verificar que `curl https://fill.papermc.io/v3/projects/paper/versions/26.4/builds` muestra el canal esperado para ese build.
- [ ] 1.2 Comprobar que cada plugin acoplado a versión (`worldedit`, `worldguard`, `blockprot-reloaded`, `packetevents`, `bluemap`, geyser/floodgate) tiene un build que declara 26.4 en Modrinth/Geyser API; verificar anotando por proyecto el `version_number` que lo declara y ninguno queda en duda.
- [ ] 1.3 Definir la lista de overrides para plugins de API pura (slug + pin exacto probado) y verificar que con `MC_VERSION=26.4` `mise run deploy --fetch-only` resuelve todos los jars sin error (los acoplados sin override deben fallar nombrando el plugin, según spec `plugin-curation`).

## 2. Pipeline server (pins, resolución y micro-plugins)

- [ ] 2.1 Actualizar `MC_VERSION=26.4` en `.env` (host) y `.env.example`, y el default de `server/scripts/common.sh`; verificar que `grep -rn "MC_VERSION:=26.4" server/scripts/common.sh` y que `.env.example` ya no lista 26.3.
- [ ] 2.2 Implementar en `server/scripts/common.sh` que `PAPER_BUILD=latest` resuelve el último build STABLE y que sin builds STABLE falla con mensaje que manda a pinear un build numérico (spec `papermc-server`); verificar con Fill real: `latest` sobre 26.3 devuelve el STABLE, y sobre un MC_VERSION sin STABLE devuelve el error esperado.
- [ ] 2.3 Agregar el mecanismo de override explícito por plugin (`PLUGIN_MC_OVERRIDES` o equivalente) en la resolución Modrinth de `deploy.sh`/`common.sh`, sin fallback silencioso, y que el marker `.jar.version` registre la versión aceptada; verificar con `mise run deploy --fetch-only` que un slug con override resuelve el build declarado para una versión anterior y un slug acoplado sin build 26.4 sigue fallando nombrándolo.
- [ ] 2.4 Subir los pins que ya tienen build 26.4 (`LUCKPERMS_VERSION=v5.5.95-bukkit`, `VEINMINER_VERSION=1.1.9`, `BLUEMAP_VERSION=5.31-paper` y los que haya tras el gate 1.2) en `.env` y `.env.example`; verificar que `deploy --fetch-only` resuelve cada uno con build que declara 26.4.
- [ ] 2.5 Subir `PAPER_VERSION` a paper-api 26.4 en `server/plugins-src/mx-event-chest/build.sh` y `server/plugins-src/mx-tributes/build.sh`, renombrar los `libs/paper-api-26.3.jar` correspondientes y recompilar; verificar que `deploy --fetch-only` regenera ambos jars (cambian los markers por hash de fuentes) y que `javac` no reporta APIs removidas.
- [ ] 2.6 Actualizar `docs/RUNBOOK.md` (tabla de errores de `MC_VERSION`, nota de waypoints, pins) y `docs/PLAYER_ACCESS.md` (`both servers run 26.4`); verificar con `grep -rn "26\.3" docs/ README.md` que solo queden menciones históricas y que los comandos documentados siguen tal cual se ejecutan.

## 3. www (copy, tests y datos por mundo)

- [ ] 3.1 Cambiar `ahora 26.3` por `ahora 26.4` en `Hero.astro`, `Tutorial.astro`, `EntradaRapida.astro`, `RulesFaq.astro` y `pages/ayuda.astro`, y corregir el caption/alt del launcher en `Tutorial.astro` si queda falso; verificar que `grep -rn "26\.3" www/src` queda vacío y que la fórmula única queda idéntica en los 5 lugares (spec `www-wording`).
- [ ] 3.2 Cambiar el periodo `1–2 semanas` por la fórmula `un mes` en `RulesFaq.astro`, `Tutorial.astro` y `EntradaRapida.astro`; verificar que `grep -rn "semanas" www/src` no aparece en copy visible y que no quedan alternantes (`4 semanas`, `30 días`).
- [ ] 3.3 Actualizar `www/test/mundos.test.mjs` (versiones de fixtures y cuentas de texto afectadas) y correr la suite de `www/test`; verificar que pasa completa con el copy nuevo (incluida la cuenta de la fórmula de versión y del aviso de no-actualizar).
- [ ] 3.4 Poner `version: 26.4` en las entradas Java del `SERVERS_JSON` de `www/.env` (host-only, mismo campo que alimenta `insignias[1]`) y verificar en `/` que cada mundo muestra `Versión 26.4` bajo su título.

## 4. Pack bonito (/bonito)

- [ ] 4.1 Reconstruir la instancia Prism 26.4 (Fabric + mods con build 26.4: Sodium, Iris, Distant Horizons, Faithful 32x, etc.) con `servers.dat` de las direcciones públicas y sin restos de LAN; verificar que la instancia abre, carga el mundo y conecta a ambos servidores (spec `www-bonito`, escenario "El pack importado conecta").
- [ ] 4.2 Publicar el release `otro-server-bonito-26.4-v1` con `mise run bonito:release` (pasa la verificación de higiene del script) y actualizar `BONITO_DESCARGA_URL`/`BONITO_SHA256` en `www/.env`; verificar que el script imprime URL/peso/SHA256 y que `/bonito` enlaza el release nuevo.
- [ ] 4.3 Ajustar la lista de mods/shaders con crédito en `bonito.astro` al set real del zip nuevo; verificar que la lista coincide con lo que trae el `.zip` y que si falta un mod su crédito desaparece junto con él.

## 5. Mantenimiento y verificación en prod (solo con gates 1.x en verde)

- [ ] 5.1 Publicar aviso en Discord con la ventana de mantenimiento ("no actualices hasta el aviso") y verificar que el mensaje queda publicado antes de tocar el server.
- [ ] 5.2 Tomar backup previo con Backuper y validar restore sobre una copia (procedimiento de `docs/RUNBOOK.md`); verificar que el backup reciente existe y que la copia restaurada arranca.
- [ ] 5.3 Deploy de survival (`mise run deploy`) + smoke test: login/`/register`, `/sethome`+`/home`+tpa, un cofre trancado con BlockProt (dueño y personas autorizadas intactos), `/trade`, muerte con grave, `/mapa` renderizando y 1 jugador Bedrock entrando por Geyser; verificar además que el log de arranque no tiene errores de plugins y que el proceso corre en el tmux `minecraft`.
- [ ] 5.4 Deploy de creative (`mise run creative:deploy`) y verificar que su `plugins/` no contiene ningún jar de gameplay (spec `plugin-curation`) y que el flat world arranca en su tmux.
- [ ] 5.5 Deploy de `www` (`mise run www:build|push|deploy`) y verificar el sitio público: los textos dicen `ahora 26.4` y `un mes`, `/bonito` enlaza el release nuevo y el formulario de whitelist sigue respondiendo.
- [ ] 5.6 Publicar el aviso "ya puedes actualizar" en Discord, retirar de `PLUGIN_MC_OVERRIDES` los plugins que ya publiquen build 26.4 y correr `openspec validate update-mc-26-4`; verificar que la lista de overrides queda solo con los pendientes reales y que la validación pasa.

## Workflow follow-up

- Archivar el change cuando el checklist esté completo y revisar el resultado archivado (`openspec validate --archived`).
