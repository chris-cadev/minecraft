import type { APIRoute } from 'astro';
import { FORM_SECRET } from 'astro:env/server';
import { createRequest, reclamarLlaveForm, purgarLlavesForm, ipReal } from '../../lib/db';
import {
  verificarFirmaFormulario,
  hayTrampa,
  esLlaveFormValida,
  NOMBRE_TRAMPA,
  NOMBRE_FIRMA,
  NOMBRE_LLAVE,
} from '../../lib/form-protection';

const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
const MOTIVO_MAX = 500;

// Rate limit suave en memoria: 10 POST / 60s por IP real. Frena flood sin
// bloquear un envío aislado. Sin Redis: se reinicia con el proceso, suficiente
// para grupo de amigos tras Cloudflare (ver ipReal).
const VENTANA_MS = 60_000;
const MAX_POSTS = 10;
const marcasPorIp = new Map<string, number[]>();

function pasaRateLimit(ip: string | null): { ok: boolean; reintentoSeg?: number } {
  const clave = ip ?? 'sin-ip';
  const ahora = Date.now();
  const marcas = (marcasPorIp.get(clave) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (marcas.length >= MAX_POSTS) {
    marcasPorIp.set(clave, marcas);
    const masVieja = marcas[0] ?? ahora;
    return { ok: false, reintentoSeg: Math.max(1, Math.ceil((VENTANA_MS - (ahora - masVieja)) / 1000)) };
  }
  marcas.push(ahora);
  marcasPorIp.set(clave, marcas);
  if (marcasPorIp.size > 1000) {
    const primera = marcasPorIp.keys().next().value;
    if (primera) marcasPorIp.delete(primera);
  }
  return { ok: true };
}

function aQuery(v: string): string {
  return encodeURIComponent(v).replace(/%20/g, '+');
}

// PRG con estilos: el POST nunca renderiza HTML directo (ese era el 400 sin
// CSS vía AstroContainer). Éxito y duplicado van a `/#confirmacion`; cualquier
// error va a `/?error=...#whitelist` y el GET lo pinta con el pipeline normal.
export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = ipReal(request.headers, clientAddress);
  const limite = pasaRateLimit(ip);
  if (!limite.ok) {
    return new Response('Demasiados intentos. Espera un minuto y prueba de nuevo.', {
      status: 429,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': String(limite.reintentoSeg ?? 60) },
    });
  }
  const form = await request.formData();
  const nombre = (form.get('nombre') ?? '').toString().trim();
  const contacto = (form.get('contacto') ?? '').toString().trim();
  const motivo = (form.get('motivo') ?? '').toString().trim().slice(0, MOTIVO_MAX);
  const firma = (form.get(NOMBRE_FIRMA) ?? '').toString();
  const llave = (form.get(NOMBRE_LLAVE) ?? '').toString();
  const trampa = (form.get(NOMBRE_TRAMPA) ?? '').toString();

  // Bot que rellena el honeypot: éxito aparente, nada guardado.
  if (hayTrampa(trampa)) {
    return new Response(null, { status: 303, headers: { Location: '/#confirmacion' } });
  }

  const valores = `nombre=${aQuery(nombre)}&contacto=${aQuery(contacto)}&motivo=${aQuery(motivo)}`;
  const firmaOk = verificarFirmaFormulario(firma, FORM_SECRET ?? '');
  if (!firmaOk.ok) {
    return new Response(null, { status: 303, headers: { Location: `/?error=firma&${valores}#whitelist` } });
  }
  if (!esLlaveFormValida(llave)) {
    return new Response(null, { status: 303, headers: { Location: `/?error=llave&${valores}#whitelist` } });
  }

  const errores: string[] = [];
  if (!NICK_RE.test(nombre)) errores.push('nombre');
  if (contacto.length < 3) errores.push('contacto');

  if (errores.length > 0) {
    return new Response(null, {
      status: 303,
      headers: { Location: `/?error=${errores.join(',')}&${valores}#whitelist` },
    });
  }

  // Limpieza oportunista de llaves vencidas (TTL 48h).
  try {
    purgarLlavesForm();
  } catch {
    /* sin DB accesible el POST igual debe intentar guardar */
  }

  // Single-use: la segunda llegada con la misma llave no duplica.
  if (!reclamarLlaveForm(llave)) {
    return new Response(null, { status: 303, headers: { Location: '/#confirmacion' } });
  }

  createRequest({
    nick: nombre,
    contacto,
    motivo,
    ip,
  });
  // Location relativa (los navegadores la resuelven contra la URL actual):
  // Response.redirect exige URL absoluta y el host público es dinámico.
  return new Response(null, {
    status: 303,
    headers: { Location: '/#confirmacion' },
  });
};
