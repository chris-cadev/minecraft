# Tasks

## 1. Página 404

- [x] 1.1 Crear `www/src/pages/404.astro` con `Base` + `Header` + `Footer`, `Astro.response.status = 404`, `noindex, nofollow`, copy en español y enlaces `Volver al inicio`, `Cómo empezar`, `Discord`, `Plugins`, `Soporte`, y verificar con `bun run build` en `www/` que compila sin errores
- [x] 1.2 Documentar copy/estilos locales mínimos siguiendo `.portada` de `plugins.astro`/`support.astro` y verificar en `bun run preview` que a 390px no hay overflow horizontal

## 2. Verificación

- [x] 2.1 Verificar ruta desconocida (ej. `/ruta-que-no-existe`) devuelve HTTP 404 con `h1` "Página no encontrada", skip-link, un solo `h1`, meta robots `noindex, nofollow` y render sin JS
- [x] 2.2 Verificar `/admin`, `/api/*` y home siguen igual: admin pide Basic 401 (o 404 plano con `PUBLIC_ONLY=1`), APIs devuelven su JSON actual y `/` sigue 200
