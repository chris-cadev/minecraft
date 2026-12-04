# Links del canal (sección About → Enlaces)

Completar en YouTube Studio → Personalización → Información básica → Enlaces.

| Título en YouTube | URL | Fuente |
|---|---|---|
| Jugar / pedir acceso | https://mc.chrislabs.net | Web oficial (confirmada) |
| Discord del grupo | https://mc.chrislabs.net/discord | Atajo de la web → redirige a `DISCORD_INVITE_URL` del server; si YouTube pide URL directa, copiar el valor de `DISCORD_INVITE_URL` del `.env` del server |
| Directos en Twitch | https://www.twitch.tv/<canal> | Reemplazar `<canal>` por `TWITCH_CHANNEL` del `.env` de `www/`; verificar que el canal existe antes de guardar |

Nota: no inventar invites de Discord/Twitch aquí — siempre tomarlos de las env vars de producción.
