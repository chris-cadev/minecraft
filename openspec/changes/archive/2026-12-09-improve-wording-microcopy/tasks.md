# Tasks

## 1. Voz base + glosario (Hero, Header, Footer)

- [x] 1.1 Reescribir Hero a voz de grupo con glosario único en `www/src/components/Hero.astro` y verificar que no queden `Aquí explico`, `nombre exacto de jugador`, `que anuncia Discord` con `grep -rn "explico\|nombre exacto de jugador\|anuncia Discord" www/src/components/Hero.astro` vacío
- [x] 1.2 Unificar `¿Qué necesitas?` a `PC o móvil`, `Conexión normal de casa`, fórmula única de versión en `Hero.astro` y verificar render con `bun run build` en `www/` sin errores
- [x] 1.3 Fijar `solo entra a quien apuntemos` y un solo CTA `Pedir acceso` en Hero/Header/Footer en `Hero.astro`, `Header.astro`, `Footer.astro` y verificar que `grep -rn "Pedir whitelist\|solo entra quien" www/src/components/` no devuelva CTAs principales

## 2. Servidores e IP sin contradicción

- [x] 2.1 Reescribir descripción ServerGrid a `mundos` + fórmula única de versión en `www/src/components/ServerGrid.astro` y verificar que no queden `Todos piden whitelist`, `actual.*ahora`, `anuncia Discord`
- [x] 2.2 Unificar vacío a `Aún no hay mundos visibles` + guía a Discord y conteo dinámico/genérico en `ServerGrid.astro` + `index.astro`, y verificar ambos títulos idénticos con `grep -rn "Aún no hay\|Todavía no hay" www/src/`
- [x] 2.3 Hacer explícito IP pública vs privada en ServerGrid + Paso 3C + Support (mismo mecanismo en los tres) y verificar leyendo los tres fragmentos seguidos sin contradicción

## 3. Discord + Directo

- [x] 3.1 Reescribir Discord H2 + `avisar/aviso` duplicado + tarjeta sin `3 mundos` fijo en `www/src/components/Discord.astro` y verificar `grep -rn "3 mundos\|recibir el aviso" www/src/components/Discord.astro` vacío
- [x] 3.2 Reescribir teaser Directo + página `/directo` a beneficio + estado offline útil en `Directo.astro` y `pages/directo.astro`, y verificar que el offline enlaza a `/` y a seguir el canal

## 4. Tutorial pasos 0–4

- [x] 4.1 Reescribir Paso 0 sin tautología (`mundo privado con whitelist` una vez) + kicker `Desde cero` en `Tutorial.astro`, y verificar que no queden `solo nuestro.*solo entren`, `para dummies`
- [x] 4.2 Reescribir Paso 1 sin muletilla `dos caminos y los dos valen`, sin `sin espacios raros`, sin botón a `#p1` en `Tutorial.astro` + `LaunchersLibres.astro`, y verificar `grep -rn "Aquí irá foto\|#p1" www/src/components/Tutorial.astro` vacío o con `Foto pendiente de la banda`
- [x] 4.3 Neutralizar los 6 placeholders `Aquí irá foto` a foto real o `Foto pendiente de la banda` en `Tutorial.astro` y verificar conteo `grep -c "Aquí irá" www/src/components/Tutorial.astro` = 0
- [x] 4.4 Reescribir Paso 2–4 con CTA `Pedir acceso`, `contraseña` (no `password`), `abre bien`, IP coherente con §2 en `Tutorial.astro`, y verificar `grep -rn "password\|abre normal\|Pide tu whitelist" www/src/components/Tutorial.astro` solo en comandos `/register`

## 5. Normas + FAQ

- [x] 5.1 Reescribir normas (`mover o romper bloques`, sin `tocar una casa`, sin `que entra pasa`) y FAQ principiante sin `Java a mano` duplicado en `www/src/components/RulesFaq.astro`, y verificar lectura en voz alta sin trabas
- [x] 5.2 Fijar versión FAQ a fórmula única + `aviso en Discord` + password-reset con sujeto consistente, y verificar `grep -rn "anuncia Discord\|del aviso" www/src/components/RulesFaq.astro` vacío

## 6. Whitelist

- [x] 6.1 Reescribir H2/descripción/lateral a `Pide acceso con tu nick`, `según tu solicitud` (no `según tu jugador`), `te avisamos por privado` en `WhitelistForm.astro`, y verificar `grep -rn "según tu jugador\|Decidimos tu acceso según" www/src/` vacío
- [x] 6.2 Reescribir labels/ayudas a `¿Cómo te aviso?`, ejemplo `Lucia_7`, motivo sin `decidir tu acceso`, confirmación con espera + Paso 3 en `WhitelistFormCard.astro`, y verificar envío válido muestra `¡Apuntado!` con siguiente paso

## 7. Donar + Launchers + Plugins teaser

- [x] 7.1 Reescribir Donar a `~$103/mes` claro + `Voluntario, sin ventajas` arriba + SPEI/OXXO por privado en `Donar.astro`, y verificar que meta/mes no usan jerga interna
- [x] 7.2 Reescribir Launchers sin `Si no lo compraste` paternalista + aviso de launchers no oficiales accionable en `LaunchersLibres.astro`, y verificar los 3 enlaces abren fuera con `rel=noopener`
- [x] 7.3 Reescribir PluginsTeaser sin `quitan fricción` repetido con `/plugins` + lista escaneable en `PluginsTeaser.astro`, y verificar comandos con `/` en `code`

## 8. Páginas secundarias

- [x] 8.1 Reescribir `/plugins` a voz única, `horno` (no `forno`), `Toque de seda`, `Shift + clic` consistente, y verificar `grep -rn "forno\|Seducción del toque\|click derecho" www/src/pages/plugins.astro` corregido
- [x] 8.2 Reescribir `/support` sin `Normalmente`, sin contradicción IP, con `Copia aquí` o `por privado` igual que §2, y verificar cada `details` termina con acción (copiar, foto, Discord con nick)
- [x] 8.3 Reescribir `/privacy-policy` y `/terms-of-service` a tuteo + `nick` + `mundos` + sin plazos inventados nuevos, y verificar `grep -rn "password\|servidores" www/src/pages/privacy-policy.astro www/src/pages/terms-of-service.astro` solo donde toca
- [x] 8.4 Reescribir `/404` a glosario único (`clic`, `mundos`, `acceso`, `Pedir acceso`) y verificar `grep -rn "click\|servidor\|whitelist\|Whitelist" www/src/pages/404.astro` vacío salvo título histórico

## 9. Verificación global

- [x] 9.1 Pasar `openspec validate --strict` y `bun run build` en `www/`, y verificar cero `Aquí irá`, cero `href="#p1"`, cero `anuncia Discord`, cero `Pedir whitelist` como CTA con `grep -rn "Aquí irá\|\"#p1\"\|anuncia Discord\|Pedir whitelist" www/src/`
- [x] 9.2 Revisar diff completo solo-texto en `git diff --stat` y verificar que solo cambian `.astro` de copy, sin `lib/`, APIs, DB ni CSS estructural
