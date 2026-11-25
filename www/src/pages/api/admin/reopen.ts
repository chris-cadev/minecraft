import type { APIRoute } from 'astro';
import { reopenRequest } from '../../../lib/db';

// Reabre una solicitud decidida: vuelve a pendiente (cola de aprobar).
export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  if (!Number.isInteger(id) || id <= 0) {
    return new Response('Solicitud inválida.', { status: 400 });
  }
  const row = reopenRequest(id);
  if (!row) {
    return new Response('Solicitud inválida.', { status: 400 });
  }
  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
