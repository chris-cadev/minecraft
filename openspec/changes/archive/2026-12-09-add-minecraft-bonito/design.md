# Design

## Context

Ver `proposal.md` para el porqué. Estado actual: `www/src/pages/index.astro` arma el flujo crítico (Hero, ServerGrid, Discord, Tutorial, PluginsTeaser, WhitelistForm); `ayuda.astro` cubre desvíos (launchers, java, errores); `plugins.astro` es el precedente de página aparte + teaser (`PluginsTeaser.astro`). La 26.3 del usuario trae Fabric + Sodium/Iris/DH + Faithful 32x + 6 shaders (~55 MB) y un `servers.dat` con LAN `192.168.100.4` que hay que reemplazar por las Playit públicas de `SERVERS_JSON`.

## Goals / Non-Goals

**Goals:**
- Compartir lo bonito sin tocar el camino entrar-en-5-pasos.
- Que el que importe vea `Otro Server · Supervivencia/Creativo` y entre con doble clic.

**Non-Goals:**
- No auto-update del pack, no soporte de rendimiento por PC, no Bedrock bonito, no hosting del .zip en el repo.

## Decisions

- **Página `/bonito` clonando `plugins.astro` + `guias.css` sobre inventar layout.** Reutiliza portada, secciones, aviso y skip-link; mantiene paridad visual y cuesta poco. Alternativa (sección grande en index) se descarta: contamina el flujo crítico.
- **Teaser mínimo, no sección.** Un aside de una línea en Tutorial Paso 1 (`¿Java y quieres que se vea bonito?`) + tarjeta pequeña tras `PluginsTeaser`. Alternativa (nada en index) pierde descubribilidad; alternativa (sección completa) mete impuesto cognitivo.
- **GitHub Release para el .zip, publicado con script + mise task (`gh`).** El repo tiene tope de 6 MB en media (van 4.65 MB); el .zip (~60-120 MB) no se commitea. Un script `www/scripts/bonito-release.sh` (llamable como `mise run bonito:release`) arma la copia limpia, verifica higiene (sin `192.168`, sin `LAN*`, sin logs/cache), genera el `.zip` o valida el exportado desde Prism, y lo sube con `gh release create` versionado (`otro-server-bonito-26.3-v1`) imprimiendo URL, peso y SHA256 para la página. Alternativas (subida manual por web, R2, Modrinth mrpack, Drive) se descartan: la manual no es repetible y las otras dan más chamba o links frágiles.
- **Direcciones desde `SERVERS_JSON` en runtime para lo visible; `servers.dat` como foto.** La página lee `loadServidores()` igual que `ServerGrid`, así si Playit cambia la página sigue bien. El .zip lleva los `tun.ply.gg` del momento; si cambian se re-exporta. No importa desfase temporal (decisión del usuario).
- **`servers.dat` curado a mano antes de exportar.** Borrar LAN, renombrar a `Otro Server · Supervivencia/Creativo`. Prism exporta tal cual lo que ve en Multijugador, así que se prepara una copia de la instancia solo para exportar. Alternativa (pedir al usuario que lo agregue a mano) pierde el detallazo del doble clic.
- **Limpieza de export documentada como checklist.** Borrar `Distant_Horizons_server_data/LAN*`, `logs/`, `cache/`, `crash-reports/`, `screenshots/`, `usercache.json`, `.packignore` personal. Se hace sobre copia, nunca sobre la instancia de juego.

## Risks / Trade-offs

- [Playit cambia y el .zip queda viejo] → Mitigación: en `/bonito` avisar que las direcciones de arriba (ServerGrid) mandan y cómo editar el servidor en Prism.
- [26.4 rompe mods y el pack deja de abrir] → Mitigación: pinnear versión 26.3 en la página, marcar el release con versión MC + loader, y fallback a guía normal.
- [PCs que no aguantan shaders] → Mitigación: recomendar MakeUp-UltraFast o Sildur's Fast primero, explicar cómo volver a vanilla, marcar como opcional sin soporte.
- [Licencias de redistribución] → Mitigación: sección de créditos con Sodium, Iris, DH, Lithium, FerriteCore, ETF/EMF, Faithful 32x, FreshAnimations, BSL, Complementary, MakeUp, Sildur's; solo redistribuir lo que sus licencias permiten con crédito.
- [Peso de descarga en datos móviles] → Mitigación: mostrar peso antes de descargar y pedir WiFi.

## Migration Plan

1. Preparar copia limpia de la instancia 26.3, curar `servers.dat` y publicar el `.zip` con `mise run bonito:release` (el script verifica higiene y sube el GitHub Release).
2. Crear `/bonito` + teaser mínimo + actualizar textos `1.21` → `26.3` con la URL, peso y SHA256 que imprimió el script.
3. Verificar: `/`, `/bonito`, `/ayuda` en 200, sin JS roto, Lighthouse sin regresión de peso, `servers.dat` importado muestra los dos Otro Server.
4. Rollback: quitar links a `/bonito` y el release; la guía normal sigue intacta.

## Open Questions

- Ninguna que bloquee specs o tareas. Queda para implementación: URL exacta del Release y peso final del .zip para pintar en el botón.
