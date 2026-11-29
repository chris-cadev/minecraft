import type { APIRoute } from 'astro';
import { DISCORD_INVITE_URL } from 'astro:env/server';

export const prerender = false;

// Atajo público /discord: redirige a la invitación configurada en
// DISCORD_INVITE_URL (única fuente, ver www/.env.example). Sin variable,
// 503 en español en vez de un destino roto.
export const GET: APIRoute = async () => {
  const invite = (DISCORD_INVITE_URL ?? '').trim();

  if (!invite) {
    return new Response(
      '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
        '<title>Discord no disponible</title></head><body>' +
        '<h1>Discord no disponible</h1>' +
        '<p>Todavía no configuramos el enlace de invitación a Discord. ' +
        'Vuelve a intentarlo más tarde.</p>' +
        '<p><a href="/">Volver al inicio</a></p>' +
        '</body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  try {
    return Response.redirect(invite, 302);
  } catch {
    return new Response(
      '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
        '<title>Discord no disponible</title></head><body>' +
        '<h1>Discord no disponible</h1>' +
        '<p>El enlace de invitación configurado no es válido. ' +
        'Avísanos por la web y lo revisamos.</p>' +
        '<p><a href="/">Volver al inicio</a></p>' +
        '</body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
};
