# Tasks

## 1. Página /ayuda y rewiring del landing

- [x] 1.1 Crear `www/src/pages/ayuda.astro` con secciones `#launchers-gratis`, `#java` y `#errores` (specs `www-ayuda`) y verificar que `/ayuda`, `/ayuda#launchers-gratis`, `/ayuda#java` y `/ayuda#errores` devuelven 200 y muestran su sección.
- [x] 1.2 Mudar `LaunchersLibres` de `index.astro` a `ayuda.astro` conservando `id="launchers-gratis"` y verificar que el landing ya no renderiza el bloque y `/ayuda#launchers-gratis` lista MCOL/FreeSM/Millida.
- [x] 1.3 Recortar Paso 1 a flujo oficial + links chicos a `/ayuda#launchers-gratis` y `/ayuda#java` (spec `www-site` happy path) y verificar que el Paso 1 no contiene "Si no lo compraste" ni pasos de Java inline.
- [x] 1.4 Linealizar Paso 3 a 3A-3C con link final a `/ayuda#errores` y mudar el 3D a la sección de errores (spec `www-site`) y verificar que el landing no contiene bloque 3D y el link resuelve.

## 2. Limpieza y layout de pasos

- [x] 2.1 Simplificar Paso 2 a `tldr` + form embebido + `figcaption` corto, sin texto duplicado ni botón "Ir a pedir acceso", y verificar que no queda ningún `href="#whitelist"` dentro del Paso 2.
- [x] 2.2 Apilar Pasos 3 y 4 a una columna full-width con variante CSS (sin tocar `.doble-camino` global) y verificar a 1280px que cada captura llena la columna manteniendo aspecto y a 390px sin overflow.
- [x] 2.3 Cambiar `<strong>T</strong>` a `<kbd>T</kbd>` en Tutorial y FAQ con nueva regla `kbd` en `guias.css`, dejando `/register` y `/login` en `<code>`, y verificar visualmente tecla vs comando distinguibles.
- [x] 2.4 Fijar el item de `/trade` en una sola línea (nowrap + recorte de texto) y verificar a desktop que no hace wrap a mitad de comando.

## 3. Wording y rebrand

- [x] 3.1 Cambiar label a `¿Dónde te contacto?` en `WhitelistFormCard` más ayuda y descripciones que lo citan (`WhitelistForm`, Paso 2) según spec `www-whitelist`, y verificar que no queda "¿Cómo te aviso?" en ningún formulario ni descripción.
- [x] 3.2 Aplicar wording pay-neutral (`Conseguir el juego` + `¿Aún no tienes Minecraft?…`) y kicker `Plugins del servidor`, y verificar con grep que no quedan "sin dinero", "no puedes comprar" ni "Extras entre amigos".
- [x] 3.3 Aplicar rebrand `Otro Server de Minecraft` en header, titles/descriptions, hero, `ServerGrid`, teasers, página de plugins y footer más barrido de "nuestros mundos / nuestra guía", y verificar con grep que no quedan residuos de la marca vieja.

## 4. Tests y verificación final

- [x] 4.1 Actualizar `onboarding.test.mjs` al nuevo cluster de Paso 1 y verificar que `node test/onboarding.test.mjs` pasa.
- [x] 4.2 Verificar que `node test/aviso-contrasena.test.mjs` sigue en verde con los 2 caminos del Paso 4 apilados.
- [x] 4.3 Correr `npm run build` en `www/`, recorrer landing + `/ayuda` a 1280px y 390px, y verificar 200 en ambas, anchors directos funcionando y sin errores JS en consola.
