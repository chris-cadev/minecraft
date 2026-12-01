# Design

## Context

See `proposal.md` — Why. Estado actual (verificado en código):

- `Hero.astro:12-17`: `h1` "Cómo jugar Minecraft con nosotros, paso a paso", subtítulo con `desde cero` + "No necesitas saber de videojuegos", y tres botones: `btn-primario` "Empezar el tutorial" → `#paso1`, `btn-calido` "Pedir acceso" → `#whitelist`, `btn` "Apoyar el server" → `#donar` (condicional `donarVisible`).
- Enlaces a la guía: `Header.astro:14` "Empezar" → `/#empezar`; `Footer.astro:8` "Ayuda" → `/#paso1`; `support.astro:20,48` "Guía paso a paso" / "la guía paso a paso" → `/#paso1`; `404.astro:23` "Cómo empezar" → `/#empezar`; `WhitelistForm.astro:31` "Mira el paso 3 mientras tanto" → `#paso1`.
- "tutorial" visible: `LaunchersLibres.astro:8` ("sigue el tutorial"), `RulesFaq.astro:81` ("¿Se suben fotos al tutorial?"). "tutorial" interno: componente `Tutorial.astro`, ids, comentarios — no son copy.
- Voz congelada por cambios sin archivar: `improve-wording-microcopy` (glosario: `Pedir acceso` como único CTA de acceso) y `tijuana-casual-tone` (tuteo casual). El reencuadre es compatible: `Pedir acceso` conserva su texto exacto, solo sube de prioridad.
- `add-umami-events-tracking` (0/16 tareas) lista el evento `hero-empezar-tutorial` y el embudo `tutorial → download → whitelist`; no hay código de tracking implementado aún, así que renombrar es barato.
- Tests: ningún test de `www/test/` assertion sobre estos labels (lightbox cuenta capturas). Riesgo bajo de rotura.
- Orden actual en `index.astro`: Hero → Directo (cond.) → ServerGrid → Donar (cond.) → Discord → Tutorial(+RulesFaq+form embebido) → LaunchersLibres → PluginsTeaser → WhitelistForm → Footer. Header nav: `Empezar`, `Servidores`, `Discord`, `Plugins`, `Directo`, `Whitelist`.

Investigación HCI que fundamenta las decisiones de densidad (NN/g):

- *"Get Started" Stops Users* (2017): los CTAs genéricos atraen clics pero dan la expectativa equivocada y detienen el escaneo posterior → refuerza retirar `Empezar el tutorial`/`Empezar`/`Ayuda` y exige scent de información en cada label.
- *F-Shaped Pattern* + *First 2 Words*: los ojos leen encabezados y primeras palabras → headings y labels front-loadeados con el verbo sustantivo (`Entrar`, `Acceso`).
- *Progressive Disclosure* (2006): lo que aparece en la pantalla inicial comunica importancia; el detalle va a un segundo nivel, etiquetado con scent claro → modelo de 3 niveles de lectura.
- *Be Succinct!* (1997): ≤50% del texto de print, bloques cortos, bullets → presupuesto de palabras del subtítulo del Hero.
- *Content Dispersion* (2023): las páginas de utilidad orientadas a tarea deben ser densas, no dispersas; esta landing es utilidad para amigos → se re-nivela densidad, no se vacía; y ninguna sección se elimina.
- Ley de Hick: cada opción visible cuesta tiempo de decisión → un solo primario en el Hero y un bloque donde el regular no tenga que decidir nada para conectar.

## Goals / Non-Goals

**Goals:**
- Quitar el marco "no sabes jugar" del Hero y de los encabezados de la guía sin tocar el contenido de los pasos.
- Invertir la jerarquía: `Pedir acceso` primario, guía secundaria.
- Unificar el verbo `entrar` en todos los enlaces que apuntan a la guía.
- Cero cambios de anclas, rutas, ids o estilos base.

**Non-Goals:**
- No reescribir los pasos del tutorial ni Paso 0 ("Minecraft es un juego de bloques…"): queda para un cambio posterior si la audiencia resulta ser 100% jugadores.
- No tocar la FAQ "Nunca jugué, ¿me voy a perder?" ni el video para principiantes: siguen sirviendo al amigo que no juega.
- No implementar el tracking Umami (cambio aparte); solo alinear el nombre del evento en sus artefactos.
- No renombrar componentes, archivos ni ids (`Tutorial.astro`, `#paso1`, `#empezar`).

## Decisions

1. **Label del botón secundario: `Ver cómo entrar`.** Alternativas descartadas: `Yo ya juego, ¿cómo entro?` (demasiado largo para botón y presupone demasiado), `Entra con la banda` (encanta pero no dice qué hay detrás del clic; queda como candidato para el h1 o campaña), `Mira los pasos` (menos explícito). `Ver cómo entrar` es invitante sin ser docente y da raíz común al verbo de todos los enlaces.
2. **Estilos del Hero:** `Pedir acceso` toma `btn-primario`; `Ver cómo entrar` toma `btn-calido` (mantiene calidez sin protagonismo); `Apoyar el server` queda como está. Alternativa (`btn` neutro/fantasma) descartada: el sitio solo tiene dos CTAs y el secundario debe seguir viéndose cálido, no descartable.
3. **Familia de enlaces hacia la guía:** Header `Empezar` → `Cómo entrar`; Footer `Ayuda` → `Cómo entrar`; support `Guía paso a paso` → `Cómo entrar paso a paso` (ambas ocurrencias); 404 `Cómo empezar` → `Cómo entrar`. `WhitelistForm.astro:31` ("Mira el paso 3 mientras tanto") y el glosario existente no cambian. Alternativa "guía" como palabra paraguas descartada: "guía" es más pasiva y repite la metáfora de manual; el verbo `entrar` comunica la acción.
4. **H1/subtítulo del Hero (propuesta concreta, ajustable al aplicar):** `h1` → "Cómo **entrar** a Minecraft <span verde>con nosotros,</span> <span ambar>paso a paso.</span>" manteniendo los spans de color; subtítulo → "Hola, esta guía es solo para amigos. Te decimos cómo entrar a nuestros mundos con whitelist: la versión que jugamos, tu nick exacto y la dirección. En unos 30 minutos estás dentro, y te acompañamos si te atoras." Se eliminan `desde cero` y "No necesitas saber de videojuegos" del Hero; la lista `1. Instala / 2. Pide acceso / 3. Entra` y el bloque "¿Qué necesitas?" no cambian.
5. **Encabezados de la sección guía:** kicker `Desde cero` → `Cómo entrar`; `h2` → "Entrar a nuestros mundos, paso a paso". La `descripcion` ("Si tienes prisa, lee solo los resúmenes…") y los pasos quedan intactos.
6. **Ids de eventos Umami:** en los artefactos de `add-umami-events-tracking`, `hero-empezar-tutorial` pasa a `hero-ver-como-entrar` y `hero-pedir-whitelist` a `hero-pedir-acceso` (coherente con el label real); el embudo `tutorial → download → whitelist` pasa a `guia → download → whitelist`. Como no hay datos históricos ni código, renombrar ahora es gratis.
7. **Orden de archivo:** archivar primero `improve-wording-microcopy` y `tijuana-casual-tone` (ambos complete) antes de archivar este cambio, para que `www-wording`/`www-tone` existan en specs principales y los deltas no compitan al crear el capability. Los nombres de requisito de este delta no solapan con los de aquel change, así que no hay conflicto de contenido.
8. **Modelo de 3 niveles de lectura (escaneo / resumen / detalle), sin eliminar secciones.** El Hero asume el nivel 1 (h1 front-loadado + subtítulo ≤30 palabras + 1 primario), la lista `1. Instala / 2. Pide acceso / 3. Entra` y ServerGrid el nivel 2, y la guía/FAQ el nivel 3 (los `<details>` de RulesFaq ya implementan disclosure). Alternativa descartada: repartir la guía en páginas separadas (`/guia/java`, `/guia/acceso`): más scent por página pero rompe anclas compartidas por WhatsApp y multiplica el trabajo de mantener la voz en más superficies; un solo documento con niveles cumple lo mismo para una audiencia de ~20 amigos.
9. **Nueva sección `Entrada rápida` inmediatamente después de `ServerGrid`.** Contenido: una línea por dato — versión (`última estable que anunciamos en Discord (ahora 1.21)`), chips de dirección copiables reutilizando los del ServerGrid, y recordatorio `entra y usa /register (contraseña)`. Recibe el mismo array `servidores` ya cargado en `index.astro` (fuente única, sin segundo fetch) y hereda el empty-state cuando no hay mundos. Alternativa descartada: fusionarlo dentro de `ServerGrid.astro` (ese componente pertenece a la paridad visual de la referencia y a la spec `www-site`; mezclar copy de onboarding ahí acopla dos cambios futuros); y condicionarlo por login (`add-login-auth` aún sin terminar): innecesario, el dato no es sensible más allá de lo que ya muestra la página entera, que es privada.
10. **Barra de saltos al inicio de la guía** con anclas existentes (`#p0–#p4`, normas y FAQ dentro de `RulesFaq` ya tienen ids; si alguno falta, se añade id, no se cambia destino). Como `ServerGrid`/`#servidores` demuestra, el patrón de chips existe; la barra es `nav` con `aria-label="Saltos de la guía"`. No se crean rutas nuevas.
11. **`<title>` y `description` de `index.astro`** pasan a la familia `entrar` (p. ej. "Entra a nuestro Minecraft privado · Guía para amigos"), por la misma regla de front-loading que los labels: el preview de Discord/WhatsApp y el buscador son la primera "pantilla de escaneo" del visitante nuevo.
12. **Los pasos del tutorial no se reescriben ni se colapsan agresivamente**: la investigación pide niveles, no ocultar la tarea de instalar (los amigos que sí necesitan Paso 1 existen — launchers gratis). La compactación adicional del doble camino de Paso 1 queda como candidato futuro, fuera de este change.

## Risks / Trade-offs

- [Riesgo] `Ver cómo entrar` puede leerse vago frente a "sabes jugar y te falta la dirección" → Mitigación: la lista de 3 pasos bajo los botones ("Instala / Pide acceso / Entra") ya aterriza el contenido; si el CTR cae tras el despliegue, el playbook de métricas de Umami tiene la regla de reescritura de CTA.
- [Riesgo] Dos deltas `www-wording` sin archivar crean ambigüedad al archivar → Mitigación: decisión 7 (orden de archivo) + nombres de requisito únicos.
- [Riesgo] Cambiar el label del CTA invalida funnel documentado en `add-umami-events-tracking` → Mitigación: decisión 6 alinea los artefactos en este mismo change, antes de que se implemente.
- [Trade-off] Mantener anclas viejas (`#empezar`, `#paso1`) con textos nuevos es levemente inconsistente para quien lea el HTML → aceptado: los enlaces compartidos por WhatsApp/Discord valen más que la estética de los ids.
- [Riesgo] Duplicación de datos entre `Entrada rápida` y `ServerGrid` (misma dirección en dos bloques) → Mitigación: fuente única (`servidores` de `index.astro`) y el bloque nuevo solo reetiqueta, no reinventa el formato; si ServerGrid cambia, entrada rápida lo sigue.
- [Riesgo] La barra de saltos añade un `nav` más y puede confundir con el Header → Mitigación: estilo chip compacto ya usado en ServerGrid y `aria-label` distinto (`Saltos de la guía`); en móvil (≤820px) el Header ya oculta sus enlaces, así que la barra es el wayfinding principal ahí.
- [Riesgo] Recortar el subtítulo del Hero a ≤30 palabras puede perder el tono cálido de "te acompañamos" → Mitigación: la frase `¿Te atoras? Manda foto en Discord` ya cubre el acompañamiento; mover `te acompañamos` al final del subtítulo si cabe en presupuesto.

## Migration Plan

Cambio de solo texto en `www/src` + edición de artefactos markdown de otro change. Despliegue por el pipeline normal del sitio (`npm run build` en `www/`, imagen docker, `deploy-www-mc-chrislabs-net` ya cubre el mecanismo). Rollback: revert del commit; sin datos, sin env, sin migraciones.
