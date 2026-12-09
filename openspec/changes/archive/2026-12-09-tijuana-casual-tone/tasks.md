# Tasks

## 1. Tuteo cooperativo base (Hero, Header ayudas)

- [x] 1.1 Pasar ayudas de Hero a `tú` + `nosotros` (`¿Te atoras? Manda foto y te hacemos paro`) y verificar con `grep -rn "usted\|deberá\|se recomienda" www/src/components/Hero.astro` vacío y lectura en voz alta
- [x] 1.2 Suavizar imperativos de Hero/meta-hero con `porfa` o futuro cooperativo donde suene a orden seca y verificar `bun run build` en `www/` sin errores

## 2. Tutorial con calor en puntos de dolor

- [x] 2.1 Reescribir Paso 0/1 (Java, versión) con `tranqui, ponte trucha` solo donde duele y verificar que `última estable que anunciamos en Discord` sigue idéntica y `grep -rn "a mano" www/src/components/Tutorial.astro` controlado a 0-1 ocurrencias
- [x] 2.2 Reescribir errores Paso 3/4 (60 segundos, whitelist, nick) con calma + acción (`vuelve a entrar, quédate tranqui, pregunta con tu nick`) y verificar cada error termina en acción concreta
- [x] 2.3 Cambiar confirmación Paso 2 a `ya eres parte de la banda` + espera por privado y verificar CTA sigue `Pedir acceso`

## 3. Discord y vacíos con banda

- [x] 3.1 Subir Discord/Directo a `banda, compa, qué onda` en 2-3 frases (no en botones) y verificar `grep -rn "wey\|qué pedo\|a huevo" www/src/components/Discord.astro www/src/components/Directo.astro` vacío
- [x] 3.2 Reescribir vacíos (ServerGrid sin mundos, offline directo, fotos pendientes) con `banda` neutra y verificar títulos siguen `Aún no hay mundos visibles` y enlazan a Discord

## 4. Léxico por niveles y verificación global

- [x] 4.1 Aplicar lista cerrada en RulesFaq/Whitelist/Donar/404/support/plugins (`clic, mundos, acceso, Pedir acceso`) y reservar spanglish a ejemplos, verificando `grep -rn "click\|forno\|Pedir whitelist" www/src/` vacío salvo `href="#whitelist"`
- [x] 4.2 Pasar verificación global `openspec validate --strict`, `bun run build` en `www/`, greps de `usted`, `wey/pedo`, `click/servidor/whitelist` en visible, y `git diff --stat` solo `.astro` copy sin `lib/` ni CSS
