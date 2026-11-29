import type { APIRoute } from 'astro';
import { listCuratedFeed } from '../../../lib/db';
import { ensureChatIngest } from '../../../lib/twitch-chat.ts';
import { overlayTokenOk } from '../../../lib/overlay';

export const GET: APIRoute = async ({ url }) => {
  if (!overlayTokenOk(url.searchParams.get('token'))) {
    return new Response('No encontrado.', { status: 404 });
  }
  ensureChatIngest();
  const after = Number(url.searchParams.get('after') ?? '0');
  const mensajes = listCuratedFeed(50).filter((m) =>
    Number.isInteger(after) && after > 0 ? m.id > after : true,
  );
  return new Response(
    JSON.stringify({
      messages: mensajes.map((m) => ({
        id: m.id,
        sender: m.sender,
        text: m.text,
        featured: m.status === 'featured',
      })),
    }),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
};
