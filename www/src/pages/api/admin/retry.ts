import type { APIRoute } from 'astro';
import { getRequest, setApplyOutcome } from '../../../lib/db';
import { applyAll, type ApplyTarget } from '../../../lib/applier';

// Reintento manual del apply para una solicitud ya aprobada.
export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  if (!Number.isInteger(id) || id <= 0) {
    return new Response('Solicitud inválida.', { status: 400 });
  }
  const row = getRequest(id);
  if (!row || row.status !== 'approved') {
    return new Response('Solicitud inválida.', { status: 400 });
  }
  let targets: ApplyTarget[] = [];
  try {
    const parsed = row.apply_target ? (JSON.parse(row.apply_target) as ApplyTarget[]) : [];
    if (Array.isArray(parsed)) targets = parsed;
  } catch {
    targets = [];
  }
  if (targets.length === 0) {
    setApplyOutcome(id, 'apply-error', null);
    return new Response(null, { status: 303, headers: { Location: '/admin/' } });
  }
  const r = await applyAll(targets);
  setApplyOutcome(id, r.state, null);
  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
