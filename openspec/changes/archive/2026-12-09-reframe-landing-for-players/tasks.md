# Tasks

## 1. Hero: jerarquía y reencuadre

- [x] 1.1 En `www/src/components/Hero.astro`, invertir los botones: `Pedir acceso` pasa a `btn btn-primario` (`href="#whitelist"`) y `Empezar el tutorial` se convierte en `btn btn-calido` con label `Ver cómo entrar` (`href="#paso1"`); `Apoyar el server` no cambia. Verificar en el HTML renderizado que el único `btn-primario` del Hero es `Pedir acceso` y que `grep -rn "Empezar el tutorial" www/src` queda vacío.
- [x] 1.2 Reescribir el `h1` del Hero a la familia "Cómo entrar a Minecraft **con nosotros,** **paso a paso.**" conservando `bloque-verde`/`bloque-ambar` y el `id="titulo-guia"`. Verificar que el `h1` ya no contiene `Cómo jugar`.
- [x] 1.3 Reescribir el subtítulo del Hero según design.md decisión 4 con presupuesto de ≤30 palabras (NN/g *Be Succinct*): sin `desde cero` ni `No necesitas saber de videojuegos`, enmarcado en entrar a nuestros mundos (versión, nick, dirección, ~30 minutos, voz de grupo + tuteo). Verificar `grep -n "desde cero\|No necesitas saber" www/src/components/Hero.astro` vacío, conteo de palabras ≤30, y que la insignia, la lista `1. Instala / 2. Pide acceso / 3. Entra` y el bloque "¿Qué necesitas?" quedan intactos.

## 2. Sección de la guía: encabezados

- [x] 2.1 En `www/src/components/Tutorial.astro`, cambiar el kicker `Desde cero` → `Cómo entrar` y el `h2` `Jugar Minecraft con amigos, desde cero` → `Entrar a nuestros mundos, paso a paso`, sin tocar `id="paso1"`, `aria-labelledby` ni el contenido de los pasos. Verificar `grep -n "desde cero\|Jugar Minecraft" www/src/components/Tutorial.astro` vacío y que la `descripcion` ("Si tienes prisa…") sigue igual.

## 3. Enlaces y nombre único de la guía

- [x] 3.1 Renombrar los labels de enlace sin cambiar destinos: `Header.astro` "Empezar" → `Cómo entrar` (mantiene `/#empezar`); `Footer.astro` "Ayuda" → `Cómo entrar` (mantiene `/#paso1`); `404.astro` "Cómo empezar" → `Cómo entrar` (mantiene `/#empezar`) y ajustar la `description` del head de `404.astro` para que no diga "cómo empezar". Verificar que cada `href` está idéntico a antes y `grep -rn "Empezar\b" www/src/components/Header.astro www/src/pages/404.astro` solo casa en clases/ids, no en copy visible.
- [x] 3.2 En `www/src/pages/support.astro`, renombrar "Guía paso a paso" (botón) → `Cómo entrar paso a paso` y el texto de enlace "la guía paso a paso" → `cómo entrar paso a paso`, ambos hacia `/#paso1`. Verificar `grep -n "paso a paso" www/src/pages/support.astro` muestra solo la nueva familia y los `href` intactos.
- [x] 3.3 Eliminar `tutorial` visible: en `www/src/components/LaunchersLibres.astro` "sigue el tutorial" → "sigue la guía", y en `www/src/components/RulesFaq.astro` el `<summary>` "¿Se suben fotos al tutorial?" → "¿Se suben fotos a la guía?". Verificar `grep -rni "tutorial" www/src --include="*.astro"` casa solo en nombres de componente/ids/comentarios/import, nunca dentro de texto visible.

## 4. Alineación de artefactos Umami

- [x] 4.1 En `openspec/changes/add-umami-events-tracking/` (design.md, proposal.md, tasks.md, specs), renombrar `hero-empezar-tutorial` → `hero-ver-como-entrar`, `hero-pedir-whitelist` → `hero-pedir-acceso` y el embudo `tutorial → download → whitelist` → `guia → download → whitelist`, y actualizar los labels citados (`Empezar el tutorial` → `Ver cómo entrar`). Verificar `grep -rn "hero-empezar-tutorial\|Empezar el tutorial" openspec/changes/add-umami-events-tracking` vacío.

## 5. Densidad y scaneabilidad (estructura, sin perder secciones)

- [x] 5.1 Crear `www/src/components/EntradaRapida.astro` según design.md decisión 9: heading `Entrada rápida` (o variante front-loadada), línea de versión con la fórmula única `última estable que anunciamos en Discord (ahora 1.21)`, chips de dirección copiables para cada backend y recordatorio `/register (contraseña)`; recibe el array `servidores` como prop (fuente única, sin fetch propio) y replica el tono de vacío de ServerGrid (`pregunta en Discord`) cuando no hay mundos. Verificar renderizado con 0, 1 y 2 backends usando `loadServidores` y que `grep -c` de direcciones en el HTML = 2 por backend (ServerGrid + Entrada rápida) desde la misma variable.
- [x] 5.2 Montar `<EntradaRapida servidores={servidores} />` en `www/src/pages/index.astro` justo después de `<ServerGrid />` y antes de Donar/Discord. Verificar que el orden de secciones en el HTML es Hero → Directo (si aplica) → Servidores → Entrada rápida → Donar (si aplica) → Discord → guía → launchers → plugins → whitelist → footer, sin secciones eliminadas.
- [x] 5.3 Añadir al inicio de `www/src/components/Tutorial.astro` una barra `nav aria-label="Saltos de la guía"` con chips a `#p0`–`#p4` más anclas de Normas y FAQ (crear el id que falte, sin mover destinos existentes). Verificar click/Enter en cada chip: scroll a la sección sin recarga, jerarquía de encabezados intacta y `aria-labelledby` de la sección inalterado.
- [x] 5.4 Actualizar `<title>` y `description` del `<Base>` en `www/src/pages/index.astro` a la familia `entrar` (p. ej. "Entra a nuestro Minecraft privado · Guía para amigos"), y los `og:`/meta si `Base.astro` los deriva de props. Verificar en el HTML generado que ninguna de las dos cadenas contiene `Cómo jugar`.

## 6. Integración

- [x] 6.1 Correr `npm run build` y los tests de `www/test/` en `www/` y verificar build limpio y tests en verde; revisar `/`, `/support` y la 404 renderizadas a 390/1440px: jerarquía de botones correcta, `Entrada rápida` visible tras Servidores con datos reales o vacío coherente, barra de saltos operativa en móvil, anclas `#empezar`/`#paso1` funcionales desde `/support` y desde un deep link directo, y sin restos de `desde cero` / `Empezar el tutorial` / `tutorial` visible.

## Workflow follow-up

- Archivar `improve-wording-microcopy` y `tijuana-casual-tone` (ambos complete) antes de archivar este change, para que `www-wording`/`www-tone` existan en specs principales (design.md decisión 7).
- Desplegar por el pipeline normal de `www` (sin env nuevo).
- Si más adelante la audiencia resulta 100% jugadora, abrir un change aparte para recortar Paso 0 ("Minecraft es un juego de bloques…"), fuera de alcance aquí.
