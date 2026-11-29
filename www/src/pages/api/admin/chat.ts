import type { APIRoute } from 'astro';
import { curateChatMessage, type ChatEstado } from '../../../lib/db';

const ACCIONES: ChatEstado[] = ['pending', 'approved', 'featured', 'hidden'];

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  const accion = (form.get('accion') ?? '').toString();

  if (!Number.isInteger(id) || id <= 0 || !ACCIONES.includes(accion as ChatEstado)) {
    return new Response('Mensaje inválido.', { status: 400 });
  }

  const row = curateChatMessage(id, accion as ChatEstado);
  if (!row) {
    return new Response('Mensaje inválido.', { status: 400 });
  }

  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/chat' },
  });
};
