import type { APIRoute } from 'astro';
import { curateChatMessage, getChatMessage, type ChatEstado } from '../../../lib/db';

const ACCIONES: ChatEstado[] = ['pending', 'approved', 'featured', 'hidden'];

function logAdmin(extra: string): void {
  // Sin secretos: solo id, acción y resultado.
  console.error(`[admin] ${extra}`);
}

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  const accion = (form.get('accion') ?? '').toString();

  if (!Number.isInteger(id) || id <= 0 || !ACCIONES.includes(accion as ChatEstado)) {
    logAdmin(`action=chat outcome=invalid id=${Number.isInteger(id) ? id : '?'}`);
    return new Response('Mensaje inválido.', { status: 400 });
  }

  const previo = getChatMessage(id);
  if (!previo) {
    logAdmin(`action=chat outcome=not-found id=${id} accion=${accion}`);
    return new Response('Mensaje inválido.', { status: 400 });
  }
  if (previo.status === accion) {
    logAdmin(`action=chat outcome=idempotent id=${id} accion=${accion}`);
    return new Response(null, {
      status: 303,
      headers: { Location: '/admin/chat' },
    });
  }

  const row = curateChatMessage(id, accion as ChatEstado);
  if (!row) {
    logAdmin(`action=chat outcome=conflict id=${id} accion=${accion}`);
    return new Response('Mensaje inválido.', { status: 400 });
  }
  logAdmin(`action=chat outcome=curated id=${id} sender=${previo.sender} de=${previo.status} a=${accion}`);

  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/chat' },
  });
};
