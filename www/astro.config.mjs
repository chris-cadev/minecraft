import { defineConfig, envField } from 'astro/config';
import node from '@astrojs/node';
import preact from '@astrojs/preact';
import dotenv from 'dotenv';

// .env solo para desarrollo local (dev/build). En producción (labserv001)
// el entorno lo pone docker-compose; el servidor standalone no lee .env.
dotenv.config();

// SSR standalone: server list (SERVERS_JSON) and whitelist/admin flows
// are rendered per request; SQLite lives at /data/whitelist.db.
const hostPublico = (process.env.PUBLIC_HOST ?? '').trim();
// checkOrigin solo con host fijo (mc.chrislabs.net): con túnel dinámico no hay
// allowlist estable y el mismo-origen ya lo cubre el middleware para /api/*.
const conHostFijo = hostPublico.length > 0;
export default defineConfig({
  output: 'server',
  // El formulario público no requiere CSRF (sin sesión); el panel admin va
  // tras Basic Auth y solo lo usan 1–2 moderadores de confianza (más token
  // __csrf firmado en los forms, ver middleware).
  security: {
    checkOrigin: conHostFijo,
  },
  // Env tipado (astro:env). Las secretas se leen de process.env en runtime
  // (docker), por eso van opcionales y el código degrada si faltan.
  env: {
    schema: {
      DISCORD_INVITE_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      SERVERS_JSON: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      TWITCH_CHANNEL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      PUBLIC_HOST: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      UMAMI_HOST_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      UMAMI_WEBSITE_ID: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      APPLIER_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      APPLIER_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      OVERLAY_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      ADMIN_USER: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      ADMIN_PASSWORD_HASH: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      PUBLIC_ONLY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      STRIPE_DONATE_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      BONITO_DESCARGA_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      BONITO_SHA256: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      DONACIONES_META: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      DONACIONES_MES: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      STRIPE_SECRET_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      STRIPE_WEBHOOK_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      FORM_SECRET: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
    },
  },
  // No usamos <Image>: servicio noop para no depender del binario sharp.
  image: {
    service: {
      entrypoint: 'astro/assets/services/noop',
    },
  },
  integrations: [preact()],
  adapter: node({
    mode: 'standalone',
  }),
});
