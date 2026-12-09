# Tasks

## 1. Redirect endpoint y variable de entorno

- [x] 1.1 Crear `www/src/pages/discord.ts` (GET, `prerender = false`) que redirija con 302 a `DISCORD_INVITE_URL` recortada, y responda 503 con mensaje en español + enlace a `/` si la variable falta o está vacía; verificar con `curl -i localhost:4321/discord` que el `Location` sea el valor configurado y que sin variable responda 503
- [x] 1.2 Cablear `DISCORD_INVITE_URL` en `.env.example` (placeholder vacío), `www/docker-compose.yml` (servicio `www`) y comentarios de `www/docker-compose.labserv001.yml`; verificar que `docker compose config` resuelve la variable y que ningún valor real de invitación queda commiteado (`git status` / `grep -r discord.gg --include="*.yml" --include="*.example" .`)

## 2. Portada y verificación integrada

- [x] 2.1 Cambiar el CTA de `www/src/components/Discord.astro` a `href="/discord"` (interno, `target="_self"`), eliminando la URL hardcodeada; verificar que la portada renderiza el botón apuntando a `/discord` y que la sección `/#discord` y su navegación siguen intactas
- [x] 2.2 Verificación punta a punta: levantar la www con `DISCORD_INVITE_URL` de prueba, comprobar `GET /` (200 con botón a `/discord`), `GET /discord` (302 al valor de prueba) y `GET /discord` sin variable (503 en español); verificar que el resto de rutas (`/`, `/api/whitelist`) no cambian de comportamiento
