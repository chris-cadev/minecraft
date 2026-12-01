import { defineMiddleware } from 'astro:middleware';
import { ADMIN_PASSWORD_HASH, ADMIN_USER, PUBLIC_ONLY } from 'astro:env/server';
import { ensurePresencia } from './lib/presencia.ts';
import crypto from 'node:crypto';

// El sondeo de presencia arranca con el proceso (astro 5.18 no trae
// src/instrumentation.ts, y el middleware es el primer módulo del grafo del
// servidor standalone). `ensurePresencia()` es idempotente y no hace nada sin
// PRESENCIA_WRITER=1, así que en build/tests queda desactivado.
try {
  ensurePresencia();
} catch {
  /* sin gate ni DB accesible: la página sigue sirviendo igual */
}

function sha256hex(s: string): string {
  return crypto.createHash('sha256').update(s, 'utf8').digest('hex');
}

function credencialesValidas(req: Request): boolean {
  const user = ADMIN_USER;
  const hash = (ADMIN_PASSWORD_HASH || '').toLowerCase();
  if (!user || !hash) return false;
  const auth = req.headers.get('authorization');
  if (!auth || !auth.startsWith('Basic ')) return false;
  let decoded: string;
  try {
    decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
  } catch {
    return false;
  }
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  const u = decoded.slice(0, i);
  const p = decoded.slice(i + 1);
  const a = Buffer.from(u);
  const b = Buffer.from(user);
  const c = Buffer.from(sha256hex(p));
  const d = Buffer.from(hash);
  return (
    a.length === b.length &&
    c.length === d.length &&
    crypto.timingSafeEqual(a, b) &&
    crypto.timingSafeEqual(c, d)
  );
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const esAdmin = pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/');
  if (!esAdmin) return next();
  // Servicio público (compose `www` con PUBLIC_ONLY=1): el panel no existe
  // aquí: 404 sin reto de auth para no revelar nada.
  if (PUBLIC_ONLY === '1') {
    return new Response('No encontrado.', { status: 404 });
  }
  if (!credencialesValidas(context.request)) {
    return new Response('Panel interno. Se requiere autenticación.', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Basic realm="Admin whitelist", charset="UTF-8"' },
    });
  }
  return next();
});
