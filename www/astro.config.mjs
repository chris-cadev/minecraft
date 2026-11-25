import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import dotenv from 'dotenv';

// .env solo para desarrollo local (dev/build). En producción (labserv001)
// el entorno lo pone docker-compose; el servidor standalone no lee .env.
dotenv.config();

// SSR standalone: server list (SERVERS_JSON) and whitelist/admin flows
// are rendered per request; SQLite lives at /data/whitelist.db.
export default defineConfig({
  output: 'server',
  // checkOrigin desactivado: el host público es dinámico (túnel playit.gg /
  // Portwarp para labserv001) y no existe allowlist estable. El formulario
  // público no requiere CSRF (sin sesión); el panel admin va tras Basic Auth
  // y solo lo usan 1–2 moderadores de confianza. Revisar si se sirve tras
  // dominio fijo + reverse proxy (entonces: checkOrigin true + allowedDomains).
  security: {
    checkOrigin: false,
  },
  // No usamos <Image>: servicio noop para no depender del binario sharp.
  image: {
    service: {
      entrypoint: 'astro/assets/services/noop',
    },
  },
  adapter: node({
    mode: 'standalone',
  }),
});
