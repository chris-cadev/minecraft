import type { APIRoute } from 'astro';
import { DISCORD_INVITE_URL, UMAMI_HOST_URL, UMAMI_WEBSITE_ID } from 'astro:env/server';

export const prerender = false;

// Tracker derivado del mismo host (sin vars nuevas): solo pinta si ambas
// vars están puestas; si falta el tracker, la página 503 sigue íntegra.
function umamiHead(): string {
  const host = (UMAMI_HOST_URL ?? '').trim().replace(/\/+$/, '');
  const id = (UMAMI_WEBSITE_ID ?? '').trim();
  if (!host || !id) return '';
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return (
    `<script defer src="${esc(host)}/script.js" data-website-id="${esc(id)}"></script>` +
    `<script defer src="${esc(host)}/recorder.js" data-website-id="${esc(id)}"></script>`
  );
}

// 503 con evento de vista (reason=sin-invite|invalido): el 302 nunca lleva
// tracker (sin HTML), así que la atribución viene de los clics origen.
function unavailable(reason: 'sin-invite' | 'invalido', mensaje: string): Response {
  const track = `<script>try{if(typeof umami!=='undefined'&&umami&&typeof umami.track==='function')umami.track('discord-503-view',{reason:'${reason}'})}catch(e){}</script>`;
  return new Response(
    '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
      '<title>Discord no disponible</title>' +
      umamiHead() +
      '</head><body>' +
      '<h1>Discord no disponible</h1>' +
      `<p>${mensaje}</p>` +
      '<p><a href="/">Volver al inicio</a></p>' +
      track +
      '</body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

// Atajo público /discord: redirige a la invitación configurada en
// DISCORD_INVITE_URL (única fuente, ver www/.env.example). Sin variable,
// 503 en español en vez de un destino roto.
export const GET: APIRoute = async () => {
  const invite = (DISCORD_INVITE_URL ?? '').trim();

  if (!invite) {
    return unavailable(
      'sin-invite',
      'Todavía no configuramos el enlace de invitación a Discord. Vuelve a intentarlo más tarde.',
    );
  }

  try {
    return Response.redirect(invite, 302);
  } catch {
    return unavailable(
      'invalido',
      'El enlace de invitación configurado no es válido. Avísanos por la web y lo revisamos.',
    );
  }
};
