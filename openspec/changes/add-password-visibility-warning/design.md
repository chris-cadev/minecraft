# Design

## Context

Ver `proposal.md - Why`. Lo que condiciona el approach:

- **El campo no puede ocultarse desde el server, y no hay palanca que mover.** El control `minecraft:text` de los diálogos (1.21.6 → 26.3) solo expone `width`, `label_visible`, `initial`, `max_length` y `multiline`. AuthMe 6.0.1 no añade máscara (su único masking es `Security.privacy.enableEmailMasking`) y su config en producción, leída el 2026-12-01 en ambas instancias, viene con `dialog.postJoin.enable: true` y `preJoin.enable: false`. El chat y el formulario Bedrock que arma Geyser tampoco tienen campo seguro.
- **El cambio es de contenido, no de infraestructura.** No toca `server/`, jars, configs remotas ni la base de AuthMe: vive en los tres componentes del landing que ya mencionan `/register` / `/login`.
- **El sitio ya promete "sin mods".** `README.md`, `docs/PLAYER_ACCESS.md` y el Paso 1 de la guía venden que no hace falta instalar nada. Cualquier solución basada en un mod de cliente choca con esa promesa y deja fuera a Bedrock.
- **El copy tiene dueño y estilo.** `tijuana-casual-tone` fija tuteo casual sin ustedeo ni vulgaridad; `reframe-landing-for-players` (13/13, sin archivar) fija los tres niveles de lectura (◉ resumen / detalle / FAQ); `flatten-server-address-rows` está **implementado en el árbol de trabajo sin commitear** (0/19 tareas marcadas): su nota fusionada `.nota-conexion` (`id="entrada-rapida"`) dentro de `ServerGrid.astro` es hoy el único bloque de conexión directa que se monta, y `EntradaRapida.astro` quedó huérfano.

## Goals / Non-Goals

**Goals:**

- Que el dato esté **en el momento en que pasa** (el paso donde teclea), no solo enterrado en la FAQ.
- Que el aviso sea **cierto y accionable**: qué hacer antes de teclear y qué hacer si alguien la vio, sin ofrecer una solución que no existe.
- Una sola fuente para la frase: si el wording cambia, cambia en un lado y las tres apariciones siguen afirmando lo mismo.
- Que Java, Bedrock y móvil queden cubiertos con la misma redacción.

**Non-Goals:**

- Cambiar el flujo de autenticación (dialog pre-join, PIN, `premium bypass`, sesiones) — cada uno es su propio change si algún día se quiere.
- Recomendar o enlazar mods de cliente desde la guía.
- Traducciones: el sitio es español-primario y `perPlayerLocale` del server no aplica a copy web.
- `docs/PLAYER_ACCESS.md` y el runbook de operadores: lo que ve el operatorio no cambia.

## Decisions

### D1: Solo copy en el sitio; el server se queda como está

Se documenta la limitación en lugar de intentar rodearla.

- **Por qué:** no existe palanca server-side (Context). Cualquier alternativa real toca el modelo de credencial o exige algo instalado en el cliente.
- **`authmebia` (teclado numérico PIN / sliders por dígito) — descartado:** plugin tercero joven, cambia la credencial a 4–8 dígitos (menos entropía que la contraseña actual), obliga a re-registrar a toda la banda en las dos bases de AuthMe y hay que re-validar todo el flujo contra Geyser/Floodgate en ambos mundos. Si algún día se quiere, es un change de `login-auth`, no de copy.
- **Mods de cliente (*Dialog Password Hider*, *SafeAuth*) — descartados:** enmascarar con `*` funciona solo en Java con Fabric/Forge, contradice la promesa "sin mods" de la guía y del README, y deja fuera a Bedrock y a móvil, que son justamente donde la ventana ya falla. Mencionarlos en la guía convertiría un caso puntual (transmitir) en un requisito de instalación.
- **`premium bypass` de AuthMe 6 — descartado aquí:** elimina el tecleo para cuentas premium verificadas criptográficamente, pero no aplica a jugadores offline ni Bedrock, que son el caso que la guía sirve. Además toca `Hooks`/PacketEvents y el orden del handshake: riesgo desproporcionado para un aviso.
- **Pedir el upstream (AuthMe + Mojang feedback) — aplazado:** no hay nada que "activar cuando llegue", porque ni AuthMe ni el esquema de diálogos tienen el flag. Si se hiciera, es un issue, no un change de este repo.

### D2: El aviso vive en el Paso 4, con una semilla arriba y una frase en cada camino

Tres piezas dentro del mismo `<article>` de `#p4`:

1. Media oración en el párrafo introductorio del paso (el que ya explica "no puedes moverte ni escribir"), para el lector de 30 segundos que solo escanea los ◉.
2. Una cláusula corta dentro de 4A y dentro de 4B ("se ve mientras la escribes"), para que el aviso acompañe al lector que usa cualquiera de los dos caminos y no dependa de que baje hasta el final.
3. Un bloque `.aviso` al cierre del paso con lo accionable: cubrir/teclear aparte si transmite o comparte pantalla, y pedir reset por Discord si alguien la leyó.

- **Por qué no solo el `.aviso` final:** el escenario *Los dos caminos del paso* de la spec no se cumple si la advertencia vive en un párrafo que se puede saltar.
- **Por qué no un cuarto paso o sección nueva:** la guía ya es larga y `reframe-landing-for-players` aposta por tres niveles de lectura dentro de lo existente; una sección "Seguridad de tu contraseña" sería el cuarto lugar donde el lector no va a mirar.
- **El aviso de "olvidé mi contraseña" que ya cierra el paso NO se fusiona:** son dos temas distintos (no puedo entrar vs. me vieron la pantalla) y mezclarlos produce un párrafo que nadie lee entero. Se conservan como dos bloques `.aviso` consecutivos, y el nuevo va primero porque aplica a todo el mundo, no solo al que tuvo el problema.

### D3: Strings compartidos en `www/src/lib/avisos.ts`

Se exportan las piezas con nombre fijo —`AVISO_CONTRASENA_VISIBLE` (bloque largo del paso), `AVISO_CORTO` (una oración) y `CLAUSULA_CAMINOS` (la cláusula mínima de 4A/4B)— y los tres componentes las consumen.

- **Por qué:** el requisito *Hechos consistentes entre largos* exige que paso, bloque de conexión y FAQ afirmen lo mismo. Hoy el copy del sitio vive inline en los `.astro` (y así se queda en lo demás), pero esta es la única cadena que se repite en tres archivos; un cambio de redacción en uno no puede dejar a los otros dos desactualizados.
- **Precedente en el repo:** `presencia.ts` ya exporta `TEXTOS_NIVEL` / `TEXTOS_ESTADO` con copy en español consumido por componentes.
- **Alternativa descartada:** duplicar el literal en `Tutorial.astro`, `RulesFaq.astro` y el bloque de entrada — el drift es justo el riesgo que la spec quiere evitar.

### D4: Dónde se dice cada cosa

- **Paso 4 (`Tutorial.astro`)**: versión larga (D2). Es el único lugar con espacio para el "qué hacer".
- **Bloque de conexión directa**: una línea al final de la nota `.nota-conexion` de `ServerGrid.astro` (la que quedó fusionada tras `flatten-server-address-rows`), reutilizando `AVISO_CORTO` sin cambiar el layout del bloque. **No** en `EntradaRapida.astro`: ya no lo monta nadie y flatten lo va a borrar.
- **FAQ (`RulesFaq.astro`)**: se toca el copy de las dos respuestas existentes (*Entro y no me puedo mover, ¿está roto?* y *Olvidé mi contraseña, ¿qué hago?*) en vez de abrir un `<details>` nuevo: la gente que busca "no me deja entrar" ya cae ahí, y un item extra en la FAQ empuja las preguntas reales hacia abajo.
- **Qué NO se escribe**: nada de "el server guarda tu contraseña cifrada" (BCRYPT es cierto pero es otro tema y suena a promesa de que nadie la ve) ni "ponte en contacto con un operador para ocultar el campo" (no existe).

### D5: La captura existente sirve; se ajusta su descripción

`/capturas/paso4-registro-ventana.png` ya muestra los campos en texto plano, que es justo el punto. Se reescriben `alt` y `figcaption` para que digen lo que la imagen muestra (los caracteres se ven mientras se escribe) en lugar de describir el formulario en abstracto. No hace falta captura nueva.

### D6: Prueba estructural sobre el HTML servido

Un caso nuevo en `www/test/` (patrón `mundos.test.mjs`: fetch del HTML de `/`, sin JS) que afirme: la cadena del aviso aparece dentro del paso 4, en el bloque de conexión directa y en la FAQ (comparando contra el string exportado por el módulo, así no puede haber drift); toda mención de *ocultar* en el copy nuevo cae dentro de una oración con negación explícita (nada de "quedará oculta"); y no aparecen las afirmaciones vetadas (`cifrad`/`encriptad` para la contraseña, "nadie puede verla", "pide que la ocultemos"). Se encadena en `test:ui` de `www/package.json` con `UI_SKIP_BUILD=1`.

- **Por qué estructural y no screenshot visual:** lo que se puede romper aquí es la presencia y la consistencia del copy, no el píxel; el estilo reutiliza `.aviso` ya probado.

## Risks / Trade-offs

- [Un aviso de seguridad puede leerse como "no juegues con esto"] → Tono: una oración factual + una acción, dentro del estilo de la banda, sin MAYÚSCULAS ni advertencia roja nueva. Si el dato asusta, la salida sigue siendo Discord.
- [Decir "se ve" invita a pedir que el server lo oculte] → Se responde por adelantado en el propio aviso: Minecraft no ofrece campo oculto; por eso se cubre la pantalla. Se prohíbe explícitamente en la spec prometer una opción inexistente.
- [El árbol de trabajo tiene `flatten-server-address-rows` sin commitear y la nota de conexión puede moverse otra vez] → D3: la línea corta es un import desde el módulo, así que mudar de componente no cambia el texto; la tarea 3.1 se ejecuta contra el archivo que contenga la nota `.nota-conexion` en el momento de implementar y el test de 4.1 busca la cadena en el HTML de `/`, no en un archivo.
- [La cláusula en 4A/4B hace el paso más largo] → Se acota a una oración corta por camino; si el paso se siente pesado, la poda va sobre la frase introductoria, no sobre el aviso.
- [Wording en español que no guste] → Todo el copy vive en `www/src/lib/avisos.ts`; ajustarlo es un commit sin tocar markup ni tests de estructura.
- [El dato aplica también al chat del server en otros contextos] → Fuera de alcance: la spec cubre el momento de entrada, que es donde se teclea la credencial.

## Migration Plan

1. Añadir `www/src/lib/avisos.ts` con el bloque largo y la línea corta.
2. Enchufarlo en `Tutorial.astro` (paso 4), en el bloque de conexión directa y en las dos respuestas de `RulesFaq.astro`; ajustar `alt`/`figcaption` de la captura.
3. `npm --prefix www run build` + el caso de `www/test/` contra el HTML de `/`.
4. Desplegar con el pipeline de siempre (`mise run www:build` / `www:push`, o el flujo de `deploy-www-mc-chrislabs-net`); no hay restart de las instancias ni cambios de config.
5. Rollback: revertir el commit y redeployar — no hay estado ni datos involucrados.

## Open Questions

- Si más adelante conviene o no un pie de página opcional tipo "¿transmites? hay mods de cliente que ocultan el campo (Java, no oficial)" para el público que sí streammea. Hoy la respuesta es no (D1) y la spec lo prohíbe; reabrirlo no cambia el resto del change.
