import type { APIRoute } from 'astro';
import { decideRequest } from '../../../lib/db';

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  const decision = (form.get('decision') ?? '').toString();
  const nota = (form.get('nota') ?? '').toString().trim();
  const mundos = form.getAll('mundos').map((m) => m.toString().trim()).filter(Boolean);

  if (!Number.isInteger(id) || id <= 0 || (decision !== 'approved' && decision !== 'rejected')) {
    return new Response('Solicitud inválida.', { status: 400 });
  }

  const partes: string[] = [];
  if (mundos.length > 0) partes.push(`Mundos: ${mundos.join(' + ')}`);
  if (nota) partes.push(nota);
  decideRequest(id, decision, partes.join(' — ') || null);

  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
