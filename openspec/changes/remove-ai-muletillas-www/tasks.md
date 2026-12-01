# Tasks

## 1. Títulos públicos sin raya larga

- [x] 1.1 Reescribir los `<title>` / `Base title=` de `index`, `support`, `plugins`, `directo`, `404`, `privacy-policy`, `terms-of-service`, `overlay/chat` y `SolicitudPagina` a formato `Nombre · Guía privada Minecraft` y verificar con `grep -rn "—" www/src/pages www/src/components/SolicitudPagina.astro` sin resultados en títulos públicos.
- [x] 1.2 Unificar títulos admin (`admin/index`, `admin/chat`) a `Admin · Revisar whitelist · Guía privada` y verificar que `grep -rn "—" www/src/pages/admin` solo muestra placeholders de celdas vacías (`|| '—'`).

## 2. Listas, estados y avisos sin raya pausa

- [x] 2.1 Reescribir `Donar.astro` (3 estados `barra-estado` + descripción `~$103…`) con punto y seguido en vez de `—` y verificar visualmente que cada estado se lee en dos frases y `grep -n "—" www/src/components/Donar.astro` queda vacío.
- [x] 2.2 Reescribir listas `PluginsTeaser.astro:10-16` y `plugins.astro:50,65,86` (`**X** — …` → `**X:** …` o coma) y quitar el `Además` inicial uniendo frases, verificando con `grep -rn "—\|^.*Además" www/src/components/PluginsTeaser.astro www/src/pages/plugins.astro` sin resultados en copy visible.
- [x] 2.3 Reescribir avisos de versión (`ServerGrid.astro:65`, `Tutorial.astro:13`, `RulesFaq.astro:70`) sin `—` y sin duplicar fórmulas, manteniendo `última estable que anunciamos en Discord (ahora 1.21)`, y verificar que `grep -rn "—" www/src/components/ServerGrid.astro www/src/components/Tutorial.astro www/src/components/RulesFaq.astro` queda vacío.
- [x] 2.4 Revisar `StreamEmbed.astro:8`, `VideoPlayer.astro:36` (comentarios), `middleware.ts:42` y `api/admin/decide.ts` (join `—`) y confirmar que son comentarios o separadores internos sin render visible, verificando que ningún cambio altera comportamiento con `grep -rn "—" www/src/lib www/src/middleware.ts`.

## 3. Barrido de muletillas y verificación final

- [x] 3.1 Correr barrido ES/EN insensible a mayúsculas sobre `www/src` (`no solo…sino también|en resumen|en conclusión|en el mundo actual|en la era digital|cabe destacar|es importante|sin lugar a dudas|fomentar|potenciar|optimizar|impulsar|abordar|profundizar|desbloquear|crucial|fundamental|esencial|robusto|integral|innovador|vibrante|holístico|fluido|¡Claro! Aquí tienes|¿Quieres que lo ampl|Como modelo de IA`) y reescribir cada hallazgo con verbo concreto o dato, verificando grep final en cero en copy visible.
- [x] 3.2 Correr `bun test` (o `bun run test`) y `astro check` en `www/` y actualizar snapshots/strings que aserten el texto viejo, verificando suite en verde.
