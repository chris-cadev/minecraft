import type { APIRoute } from 'astro';
import { decideRequest, setApplyOutcome, setNote } from '../../../lib/db';
import { applyAll, buildTargets } from '../../../lib/applier';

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
  if (decision === 'approved') {
    const row = decideRequest(id, decision, null);
    if (!row) {
      return new Response('Solicitud inválida.', { status: 400 });
    }
    const { targets, unknownBackends } = buildTargets(mundos, row.nick);
    if (nota) partes.push(nota);
    setApplyOutcome(id, 'pending', JSON.stringify(targets.length > 0 ? targets : null));
    if (unknownBackends.length > 0) {
      setApplyOutcome(id, 'apply-error', null);
      partes.push(`Backend sin instancia: ${unknownBackends.join(', ')}`);
      setNote(id, partes.join(' · ') || null);
    } else {
      const r = await applyAll(targets);
      setApplyOutcome(id, r.state, null);
      partes.push(r.state === 'applied' ? 'Aplicado' : `Apply: ${r.state}${r.detail ? ` (${r.detail})` : ''}`);
      setNote(id, partes.join(' · ') || null);
    }
  } else {
    if (nota) partes.push(nota);
    decideRequest(id, decision, partes.join(' · ') || null);
  }

  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
