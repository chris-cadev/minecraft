import { defineMiddleware } from 'astro:middleware';
import { ADMIN_PASSWORD_HASH, ADMIN_USER, PUBLIC_ONLY, PUBLIC_HOST, FORM_SECRET } from 'astro:env/server';
import { ensurePresencia } from './lib/presencia.ts';
import { verificarCsrfAdmin, NOMBRE_CSRF } from './lib/form-protection.ts';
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

// Caché de edge solo para el landing anónimo (cambio www-preact-lazy): el
// primero tras el silencio recibe snapshot mientras el edge revalida en
// fondo. Con query (?error=… refleja input del visitante) jamás se cachea:
// sería filtrar el nick/contacto de uno al siguiente.
function conCacheDelLanding(context: { url: URL; request: Request }, respuesta: Response): Response {
  const { pathname } = context.url;
  if ((context.request.method === 'GET' || context.request.method === 'HEAD') && pathname === '/') {
    if ([...context.url.searchParams.keys()].length === 0) {
      respuesta.headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    } else {
      respuesta.headers.set('Cache-Control', 'private, no-store');
    }
  }
  return respuesta;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  // POSTs a /api/* solo mismo-origen: bloquea forms cross-site sin romper
  // curl (sin Origin) ni túnel local (127.0.0.1/localhost permitidos).
  if (context.request.method === 'POST' && pathname.startsWith('/api/')) {
    const origen = context.request.headers.get('origin') ?? context.request.headers.get('referer');
    if (origen) {
      let hostOrigen: string | null = null;
      try {
        hostOrigen = new URL(origen).hostname.toLowerCase();
      } catch {
        hostOrigen = null;
      }
      const permitidos = new Set(
        [context.url.hostname.toLowerCase(), '127.0.0.1', 'localhost'].concat(
          (PUBLIC_HOST ?? '').trim() ? [(PUBLIC_HOST ?? '').trim().toLowerCase().split(':')[0]] : [],
        ),
      );
      if (!hostOrigen || !permitidos.has(hostOrigen)) {
        return new Response('Origen no permitido.', { status: 403 });
      }
    }
  }
  const esAdmin = pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/');
  if (!esAdmin) return conCacheDelLanding(context, await next());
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
  // CSRF admin: el navegador cachea el Basic y lo reenvía solo; el token
  // firmado ata cada POST al usuario y a una ventana de 12h.
  if (context.request.method === 'POST' && pathname.startsWith('/api/admin/')) {
    const secreto = (FORM_SECRET ?? '').trim() || (ADMIN_PASSWORD_HASH ?? '').toLowerCase();
    let token: string | null = null;
    try {
      const copia = context.request.clone();
      const form = await copia.formData();
      token = (form.get(NOMBRE_CSRF) ?? '').toString() || null;
    } catch {
      token = null;
    }
    if (!verificarCsrfAdmin(token, ADMIN_USER ?? '', secreto).ok) {
      return new Response('Token inválido. Recarga el panel e intenta de nuevo.', { status: 403 });
    }
  }
  const respuesta = await next();
  return conCacheDelLanding(context, respuesta);
});
