# Proposal

## Why

Hoy la contraseña se ve **en pantalla mientras se teclea** y el sitio no lo dice ni una vez. No es un descuido nuestro: Minecraft no ofrece un campo oculto. Verificado el 2026-12-01 contra el esquema vanilla de diálogos (1.21.6 → 26.3), la config de AuthMe 6.0.1 corriendo en ambos mundos y la documentación de proyectos equivalents:

- El control `minecraft:text` de un diálogo solo acepta `width`, `label_visible`, `initial`, `max_length` y `multiline`. **No existe** `secure` / `mask` / `obfuscate` en el esquema de diálogos ([minecraft.wiki/w/Dialog](https://minecraft.wiki/w/Dialog)).
- AuthMe 6.0.1 (`dialog.postJoin.enable: true`, `preJoin.enable: false`, survival y creative) no expone ninguna opción de enmascarado; su único masking es `Security.privacy.enableEmailMasking`, para correos.
- Tampoco hay máscara en el chat (`/login`, `/register`) ni en el formulario Bedrock que arma Geyser: ningún cliente puede convertir esos campos en puntos.
- Los plugins de terceros que construyen diálogos de AuthMe lo dicen tal cual: *"Passwords are visible while typing. This is a limitation of Minecraft's vanilla Dialog API and cannot currently be hidden."*

Para un jugador que transmite en vivo, comparte pantalla en una llamada o está en un salón de clases / café internet, eso significa que su credencial queda a la vista. Lo que sí podemos hacer, sin tocar el server y sin pedirle mods a nadie, es **avisarle en el paso donde ocurre**: la guía hoy solo dice "No compartas tu contraseña con nadie" (pensado en otra persona) y la FAQ del login no menciona la pantalla.

## What Changes

- **Paso 4 de la guía** (`#p4`, "Crea tu contraseña"): un aviso visible y en tono de la banda, junto a los dos caminos (4A ventana y 4B chat), de que la contraseña se ve mientras la escribes y de que Minecraft no tiene forma de ocultarla. Qué hacer con eso: cubrir la pantalla o teclear aparte si estás transmitiendo/compartiendo pantalla, y pedir reset por Discord si alguien la alcanzó a ver.
- **Precisión, no susto**: el mismo bloque aclara lo contrario que la gente supone — lo que tecleas **no** se manda al chat del mundo ni lo ven otros jugadores (`/login` y `/register` son comandos, no mensajes). El riesgo es quien te ve la pantalla, no el server. Sin lenguaje de miedo y sin prometer una seguridad que no existe.
- **Mismo mensaje, versión corta, en los otros dos puntos donde se lee el comando**: la nota de conexión directa de `ServerGrid.astro` (`.nota-conexion`, `id="entrada-rapida"`) y la FAQ (`Entro y no me puedo mover` y `Olvidé mi contraseña`). Una sola idea, repetida en tres lugares con distinta longitud, sin convertir la guía en un aviso de seguridad.
- **Java y Bedrock cubiertos con las mismas palabras**: el copy no puede depender de "la ventana" a secas, porque en Bedrock/móvil eso llega como formulario y en algunos móviles ni sale (hoy ya lo documenta el paso 4B). La advertencia tiene que aplicar a ventana, formulario y chat por igual.
- **La captura del registro sigue sirviendo**: `paso4-registro-ventana.png` muestra los campos en texto plano, que ahora es exactamente el punto; se ajusta su `alt`/`figcaption` para decir lo que ya se ve.
- **Sin cambios en el server**: AuthMe 6.0.1 queda como está (dialog post-join ON, pre-join OFF), sin plugin nuevo, sin config nueva, sin restart. Cero impacto en `login-auth`, en la whitelist ni en la base de AuthMe.
- **Alternativas que se descartan aquí** (con su porqué en `design.md`): teclado numérico PIN con el addon `authmebia` (rompe el modelo de credencial y obliga a re-registrar a todos), mods de cliente como *Dialog Password Hider* o *SafeAuth* (choca con la promesa de "sin mods" y no existe en Bedrock), y `premium bypass` de AuthMe (no aplica a offline ni Bedrock).

## Capabilities

### New Capabilities

- `www-login-guidance`: lo que el sitio le debe decir a un jugador sobre **crear y teclear su contraseña** — dónde aparece el aviso, qué afirma, qué no afirma, y que aplica igual a Java, Bedrock y móvil. Borde duradero: puede absorber después el copy de recuperación de contraseña y de compartir cuenta, que hoy vive repartido entre la guía y la FAQ.

### Modified Capabilities

- Ninguna. `www-site` (paridad visual, medios), `www-whitelist` y `login-auth` no cambian de requisito: esto es copy nuevo encima de la guía, no una modificación de comportamiento del server ni del sistema de diseño.

## Impact

- **Componentes**: `www/src/components/Tutorial.astro` (bloque de aviso en `#p4`, alt/figcaption de la captura), `www/src/components/ServerGrid.astro` (una línea en la nota de conexión directa) y `www/src/components/RulesFaq.astro` (dos respuestas de la FAQ). Sin CSS nuevo: reutiliza `.aviso` de `guias.css` y la nota existente de `ServerGrid`, y no toca tokens de color.
- **Pruebas**: un caso de estructura en `www/test/` sobre el HTML renderizado de `/` (aviso presente en el paso 4, en la nota de conexión y en la FAQ, sin claim de "cifrado"/"oculto", sin `usted`, legible a 390px). Sumarlo a `test:ui` en `www/package.json`.
- **Coordinación con changes sin archivar**:
  - `flatten-server-address-rows` (0/19 marcadas, **ya implementado en el árbol de trabajo sin commitear**): el recordatorio `/register` ya no vive en `EntradaRapida.astro` sino en la nota fusionada de `ServerGrid.astro`, y `EntradaRapida.astro` quedó huérfano (nadie lo importa; su borrado es la tarea 3.2 de ese change). **Por eso este change escribe la línea corta en `ServerGrid.astro` y no toca `EntradaRapida.astro`**: si se edita el huérfano, el aviso nunca llega al visitante y el diff se pierde cuando flatten borre el archivo.
  - `reframe-landing-for-players` (13/13, pendiente de archivar) define en `www-scannability` el requisito *Entrada directa para quien ya tiene acceso*, que pide "el recordatorio del comando `/register`" en ese bloque. Añadirle la advertencia **no lo contradice** (sigue siendo un bloque compacto con el recordatorio), así que no se declara como modificado; queda como nota para cuando se archive.
- **Fuera de alcance**: `docs/PLAYER_ACCESS.md` y el runbook de operadores (el operatorio no cambia), la localización del texto dentro del juego (eso lo cubre `localize-server-ingame-text`), y cualquier cambio de plugin/config en AuthMe.
