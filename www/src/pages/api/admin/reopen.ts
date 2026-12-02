import type { APIRoute } from 'astro';
import { getRequest, reopenRequest } from '../../../lib/db';

// Reabre una solicitud decidida: vuelve a pendiente (cola de aprobar).
// Idempotente: si ya está pendiente, redirige sin mutar.
function logAdmin(extra: string): void {
  console.error(`[admin] ${extra}`);
}

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  if (!Number.isInteger(id) || id <= 0) {
    logAdmin(`action=reopen outcome=invalid id=${Number.isInteger(id) ? id : '?'}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }
  const previa = getRequest(id);
  if (!previa) {
    logAdmin(`action=reopen outcome=not-found id=${id}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }
  if (previa.status === 'pending') {
    logAdmin(`action=reopen outcome=idempotent id=${id} nick=${previa.nick}`);
    return new Response(null, {
      status: 303,
      headers: { Location: '/admin/' },
    });
  }
  const row = reopenRequest(id);
  if (!row) {
    logAdmin(`action=reopen outcome=conflict id=${id}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }
  logAdmin(`action=reopen outcome=reopened id=${id} nick=${row.nick} de=${previa.status}`);
  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
