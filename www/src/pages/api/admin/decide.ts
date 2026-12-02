import type { APIRoute } from 'astro';
import { decideRequest, getRequest, setApplyOutcome, setNote } from '../../../lib/db';
import { applyAll, buildTargets, serializeApplyTarget } from '../../../lib/applier';

function logAdmin(extra: string): void {
  // Una línea por POST, sin secretos: sin tokens, sin notas libres, sin cuerpos.
  console.error(`[admin] ${extra}`);
}

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  const decision = (form.get('decision') ?? '').toString();
  const nota = (form.get('nota') ?? '').toString().trim();
  const mundos = form.getAll('mundos').map((m) => m.toString().trim()).filter(Boolean);

  if (!Number.isInteger(id) || id <= 0 || (decision !== 'approved' && decision !== 'rejected')) {
    logAdmin(`action=decide outcome=invalid id=${Number.isInteger(id) ? id : '?'}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }

  const previa = getRequest(id);
  if (!previa) {
    logAdmin(`action=decide outcome=not-found id=${id} decision=${decision}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }
  if (previa.status !== 'pending') {
    if (previa.status === decision) {
      logAdmin(`action=decide outcome=idempotent id=${id} nick=${previa.nick} decision=${decision}`);
      return new Response(null, {
        status: 303,
        headers: { Location: '/admin/' },
      });
    }
    logAdmin(`action=decide outcome=conflict id=${id} nick=${previa.nick} decision=${decision} actual=${previa.status}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }

  const partes: string[] = [];
  if (decision === 'approved') {
    const row = decideRequest(id, decision, null);
    if (!row) {
      logAdmin(`action=decide outcome=conflict id=${id} decision=${decision} actual=decided-elsewhere`);
      return new Response('Solicitud inválida.', { status: 400 });
    }
    const { targets, unknownBackends, invalidNames } = buildTargets(mundos, row.nick);
    if (nota) partes.push(nota);
    // Siempre se guarda lo intentado (targets + mundos crudos): el comando
    // manual renderiza y el retry puede re-resolver tras un fix de config.
    const intento = serializeApplyTarget(targets, mundos);
    setApplyOutcome(id, 'pending', intento);
    if (unknownBackends.length > 0 || invalidNames.length > 0) {
      setApplyOutcome(id, 'apply-error', intento);
      if (unknownBackends.length > 0) {
        partes.push(`Backend sin instancia: ${unknownBackends.join(', ')} (intentado: ${mundos.join(', ') || '—'})`);
      }
      if (invalidNames.length > 0) {
        partes.push(`Nombre inválido para el comando: ${invalidNames.join(', ')}`);
      }
      setNote(id, partes.join(' · ') || null);
      logAdmin(`action=decide outcome=apply-error id=${id} nick=${row.nick} reason=preflight detail=${[...unknownBackends, ...invalidNames].join(',')}`);
    } else {
      const r = await applyAll(targets);
      setApplyOutcome(id, r.state, intento);
      partes.push(r.state === 'applied' ? 'Aplicado' : `Apply: ${r.state}${r.detail ? ` (${r.detail})` : ''}`);
      setNote(id, partes.join(' · ') || null);
      logAdmin(`action=decide outcome=${r.state} id=${id} nick=${row.nick} targets=${targets.length}${r.detail ? ` detail=${r.detail.slice(0, 120)}` : ''}`);
    }
  } else {
    if (nota) partes.push(nota);
    decideRequest(id, decision, partes.join(' · ') || null);
    logAdmin(`action=decide outcome=decided id=${id} nick=${previa.nick} decision=${decision}`);
  }

  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
