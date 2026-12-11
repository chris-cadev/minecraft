# Tasks

## 1. Fuente única del copy (`www/src/lib/avisos.ts`)

- [x] 1.1 Crear `www/src/lib/avisos.ts` (solo strings en español, sin imports de Astro) exportando: el bloque largo del paso, la línea corta de una oración y la cláusula mínima para los caminos; verificar que `npm --prefix www run build` pasa sin errores de tipos y que `grep -c "astro" www/src/lib/avisos.ts` da 0
- [x] 1.2 Redactar las tres piezas en tuteo casual (una idea por frase, sin `usted`/`deberá`/`se recomienda`, sin MAYÚSCULAS de alarma) cubriendo: se ve mientras tecleas, Minecraft no ofrece campo oculto, el comando no se difunde en el chat, acción antes de teclear y reset por Discord si alguien la vio; verificar con `grep -nE "usted|deberá|se recomienda|Estimado" www/src/lib/avisos.ts` (sin resultados) y leyendo el módulo
- [x] 1.3 Asegurar que toda mención de *ocultar* quede dentro de una oración con negación explícita y que no aparezcan las afirmaciones vetadas (`cifrad`/`encriptad` aplicadas a la contraseña, "nadie puede verla", "pide que la ocultemos"); verificar con `grep -niE "ocult|cifrad|encriptad" www/src/lib/avisos.ts` revisando cada coincidencia a mano

## 2. Paso 4 de la guía (`Tutorial.astro`)

- [x] 2.1 Importar el módulo en `www/src/components/Tutorial.astro` y añadir la media oración al párrafo introductorio de `#p4` (el de "no puedes moverte ni escribir"); verificar en el HTML servido de `/` (preview) que la frase cae dentro del `<article>` de `#p4` antes de `.doble-camino`
- [x] 2.2 Añadir la cláusula corta dentro de 4A (camino de la ventana) y dentro de 4B (camino del chat); verificar que los dos bloques `.camino` del paso contienen la cadena del módulo en el HTML renderizado
- [x] 2.3 Insertar el bloque `.aviso` nuevo al cierre del paso, **antes** del aviso existente de "olvidé mi contraseña", con lo accionable (cubrir/teclear aparte si transmites o compartes pantalla; pedir reset por Discord si alguien la leyó) reutilizando la clase `.aviso` de `guias.css`; verificar que el HTML muestra dos bloques `.aviso` separados y que `git diff` no añade reglas CSS ni tokens de color nuevos
- [x] 2.4 Reescribir el `alt` y el `figcaption` de `/capturas/paso4-registro-ventana.png` para que digen lo que la imagen muestra (los caracteres se ven mientras se escribe); verificar que la imagen, su ruta y las demás capturas del paso no cambian en el diff

## 3. Bloque de conexión directa y FAQ

- [x] 3.1 Añadir la línea corta del módulo al final de la nota de conexión directa en `www/src/components/ServerGrid.astro` (`.nota-conexion`, `id="entrada-rapida"`), junto al recordatorio `/register` / `/login`, sin tocar el layout ni su CSS; verificar que el HTML de `/` muestra `AVISO_CORTO` en esa nota y que **no** se edita `www/src/components/EntradaRapida.astro` (huérfano, `grep -rn "EntradaRapida" www/src` sigue sin resultados)
- [x] 3.2 Actualizar las dos respuestas de `www/src/components/RulesFaq.astro` (*Entro y no me puedo mover, ¿está roto?*, *Olvidé mi contraseña, ¿qué hago?*) consumiendo la cadena del módulo, **sin** abrir un `<details>` nuevo; verificar contando `<details>` en el archivo antes y después (mismo número) y que ambas respuestas contienen la cadena
- [x] 3.3 Eliminar cualquier duplicado literal del aviso fuera del módulo; verificar con `grep -rn "<fragmento de la frase>" www/src` que solo aparece en `avisos.ts` (los componentes lo importan)

## 4. Prueba de estructura y tono

- [x] 4.1 Crear `www/test/aviso-contrasena.test.mjs` siguiendo el patrón de `mundos.test.mjs` + `fixtures.mjs` (leer el HTML servido de `/` sin ejecutar JS): la cadena del módulo aparece en el paso 4, en el bloque de conexión y en la FAQ; ninguna frase vetada del 1.3 aparece; cada `ocult` va en oración negada. Verificar con `node test/aviso-contrasena.test.mjs` desde `www/` (exit 0) y comprobando que la suite falla si se quita temporalmente una de las tres apariciones (y revirtiendo después)
- [x] 4.2 Encadenar la suite en `scripts.test:ui` de `www/package.json` con `UI_SKIP_BUILD=1` igual que las demás; verificar que `npm --prefix www run test:ui` corre la nueva suite dentro del mismo build
- [x] 4.3 Verificar responsive y accesibilidad básica del aviso a 390px (sin `overflow-x` en la página, texto completo visible, foco del teclado sin cambios en los bloques vecinos) usando la misma sesión de `fixtures.mjs`; documentar el resultado en el commit

## 5. Integración y despliegue

- [x] 5.1 Confirmar que el change no toca el server: `git status`/`git diff --stat` solo muestra archivos bajo `www/` (ningún `server/**`, ninguna config de AuthMe, ninguna tarea de `mise.toml`); verificar leyendo el diff
- [x] 5.2 Revisar la guía completa en preview (`npm --prefix www run preview`) en escritorio y móvil: el aviso del paso 4 se lee como parte del paso y no rompe la barra de saltos ni el orden Paso 0–4; verificar visiblemente
- [ ] 5.3 Desplegar con el pipeline existente del sitio (`mise run www:build` + `www:push`, o `www:deploy` según `deploy-www-mc-chrislabs-net`) y verificar en producción que `/` muestra el aviso en los tres puntos, leyendo el HTML servido de `https://mc.chrislabs.net/`
- [x] 5.4 Anotar en `openspec/changes/add-password-visibility-warning/` la coordinación con `reframe-landing-for-players` (el requisito *Entrada directa para quien ya tiene acceso* sigue cumpliéndose con la línea añadida) y con `flatten-server-address-rows` (archivo donde aterrizó la línea del 3.1); verificar que la nota nombra los dos changes

## Workflow follow-up

- Archive the change once the deployed copy is reviewed and approved (`openspec archive`), so `www-login-guidance` lands in `openspec/specs/`.
- Verify the archived main spec keeps all six requirements and their scenarios.
