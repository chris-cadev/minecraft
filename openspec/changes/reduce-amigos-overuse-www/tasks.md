# Tasks

## 1. Base compartida (header, hero, secciones home)

- [x] 1.1 Reescribir tagline de `Header.astro` a `Servidor privado · Con whitelist` y verificar con `rg -n "amig" www/src/components/Header.astro` que queda en 0
- [x] 1.2 Reescribir subtítulo de `Hero.astro` a servidor privado sin "amigos" (conservar insignia "No la compartas fuera del grupo") y verificar visualmente `/` y con `rg -n "amig" www/src/components/Hero.astro`
- [x] 1.3 Reescribir `Discord.astro` ("Mundos entre amigos" → "Con whitelist") y `ServerGrid.astro` ("mundos entre amigos" → "mundos privados") y verificar con `rg -n "amig" www/src/components/Discord.astro www/src/components/ServerGrid.astro`
- [x] 1.4 Reescribir `Tutorial.astro` paso 0 ("solo entran amigos" → "solo entra quien tiene acceso (whitelist)") y `RulesFaq.astro` ("Normas entre amigos" → "Normas de convivencia", "Dudas de amigos" → "Dudas frecuentes") y verificar con `rg -n "amig" www/src/components/Tutorial.astro www/src/components/RulesFaq.astro`

## 2. Home y Plugins

- [x] 2.1 Reescribir meta de `index.astro` (title/description sin "para amigos") y verificar en HTML renderizado que `<title>` y meta description ya no contienen "amigos"
- [x] 2.2 Reescribir `PluginsTeaser.astro` (descripcion + "Ir a ver a amigos"/"sumar amigos" → "otro jugador"/"personas que autorices") y verificar con `rg -n "amig" www/src/components/PluginsTeaser.astro` que solo queda lo funcional si aplica
- [x] 2.3 Reescribir `plugins.astro` (descripcion "cofres que solo abren tus amigos" → "personas que autorices", "amigos por nombre" → "personas por nombre"; conservar `/bp friends` literal) y verificar con `rg -n "amig" www/src/pages/plugins.astro` y lectura de la sección cofres

## 3. Soporte y legales

- [x] 3.1 Reescribir `support.astro` ("lista de amigos" → "lista de acceso", "su dueño y sus amigos" → "su dueño y las personas que autorice"; conservar "fuera del grupo") y verificar con `rg -n "amig" www/src/pages/support.astro` en 0
- [x] 3.2 Reescribir `terms-of-service.astro` (description, "Mundos privados entre amigos" → "con whitelist", heading → "Grupo privado, con whitelist", "guía privada de amigos" → "guía privada del grupo", "Mundos de amigos sin SLA" → "Mundos privados sin SLA") y verificar con `rg -n "amig" www/src/pages/terms-of-service.astro` que queda <= 1
- [x] 3.3 Reescribir `privacy-policy.astro` ("guía privada entre amigos" → "guía privada del grupo") y verificar con `rg -n "amig" www/src/pages/privacy-policy.astro` en 0

## 4. Verificación integral

- [x] 4.1 Pasar auditoría global `rg -i "amig" www/src/pages www/src/components` y verificar total <= 8, todo en contextos permitidos (privacidad/whitelist/comando literal), más `rg -i "de amigos|entre amigos|para amigos" www/src` documentado
- [x] 4.2 Correr `bun run check` en `www/` y `bun run build` (o `astro check/build` según package.json) y verificar que ambos pasan sin errores de copy/rutas
- [x] 4.3 Revisión visual de `/`, `/plugins`, `/support`, `/terms-of-service`, `/privacy-policy` a 390px y desktop y verificar que no hay cambios de layout, headings ni navegación, solo texto
