# Nota de coordinación

Donde aterrizó cada pieza del aviso al implementar (2026-12-01). Copia de trabajo; se va con el change al archivar.

## flatten-server-address-rows

- La **línea corta** (`AVISO_CORTO`) aterrizó en `www/src/components/ServerGrid.astro`, dentro de la nota fusionada `.nota-conexion` (`id="entrada-rapida"`), pegada al recordatorio `/register` / `/login`. **No** en `www/src/components/EntradaRapida.astro`: sigue huérfano (`grep -rn "EntradaRapida" www/src` sin resultados) y flatten lo borra en su tarea 3.2. Si ese change se reorganiza otra vez, solo cambia el archivo: el texto vive en `www/src/lib/avisos.ts` y el test lo busca en el HTML de `/`, no en un componente.
- `www/test/mundos.test.mjs` (suite de flatten) sigue en verde con la nota alargada: la verificación propia es `www/test/aviso-contrasena.test.mjs`, ya encadenada en `test:ui`.

## reframe-landing-for-players

- Su requisito `www-scannability › Entrada directa para quien ya tiene acceso` pide versión + direcciones copiables + recordatorio `/register` en un bloque compacto sin leer la guía. **Se sigue cumpliendo**: la línea añadida es una oración dentro de esa misma nota, el bloque no crece a sección ni se vuelve a bifurcar.
- Por eso `www-scannability` no aparece como Modified en `proposal.md`. Si al archivar reframe alguien quiere el dato explícito en su spec, el delta correcto es añadir a ese requisito un escenario de "la nota avisa que la contraseña se ve", no un requisito nuevo.

## Pendiente a propósito (sesión 2026-12-01)

- **Tarea 5.3 (desplegar) sin ejecutar.** `mise run www:deploy` construye desde el árbol de trabajo, y el árbol lleva 86 archivos dirty de otros changes sin commitear; desplegar ahora metería en producción el listado de mundos de `flatten-server-address-rows` (0/19 tareas marcadas) bajo el nombre de este change. Decisión del dueño: esperar.
- **Commit aplazado por enredo, no por duda.** Mis líneas viven dentro de hunks ajenos sin commitear: el `{AVISO_CORTO}` de `ServerGrid.astro` está dentro del bloque `.nota-conexion` que no existe en HEAD; el segmento que añadí a `test:ui` es una línea que HEAD tampoco tiene; y la guía de `Tutorial.astro`/`RulesFaq.astro` que rodea mis cambios es trabajo de `reframe-landing-for-players`. Stagear solo lo mío deja `node test/aviso-contrasena.test.mjs` fallando 3 asserts en ese commit. Al aterrizar los commits de la sesión, este change son 6 archivos: `www/src/lib/avisos.ts`, `www/test/aviso-contrasena.test.mjs` (ambos nuevos), `www/src/components/{Tutorial,ServerGrid,RulesFaq}.astro`, `www/package.json` y esta carpeta.
- **Verificado con todo el árbol actual**: build OK, suite nueva 28/28 (y 25/28 con exit 1 al quitar la línea de la nota, ya revertido), cadena completa `npm run test:ui` en verde, capturas a 1280px y 390px sin desbordes ni foco extra.

## Reglas que se llevaron los tres puntos del copy

- Un solo texto sirve a Java, Bedrock y móvil: las cadenas no dicen "la ventana" a secas (`te salga ventana, formulario de Bedrock o el chat`).
- Toda mención de *ocult* va negada ("Minecraft no trae un campo que oculte…"), y ni el `alt` de la captura ni las FAQ prometen campo seguro, cifrado, mods ni opción del server.
- El paso 4 conserva sus dos bloques `.aviso` separados: el nuevo (pantalla) va primero, el de "olvidé mi contraseña" después.
