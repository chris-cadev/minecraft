import type { APIRoute } from 'astro';
import { getRequest, setApplyOutcome, setNote } from '../../../lib/db';
import { applyAll, buildTargets, parseApplyTarget, serializeApplyTarget, asResolved } from '../../../lib/applier';

function logAdmin(extra: string): void {
  console.error(`[admin] ${extra}`);
}

// Reintento manual del apply para una solicitud ya aprobada.
// Re-resuelve los mundos crudos con el mapa vigente: tras corregir
// la config (p. ej. un backend antes desconocido) el retry recupera.
export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const id = Number((form.get('id') ?? '').toString());
  if (!Number.isInteger(id) || id <= 0) {
    logAdmin(`action=retry outcome=invalid id=${Number.isInteger(id) ? id : '?'}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }
  const row = getRequest(id);
  if (!row || row.status !== 'approved') {
    logAdmin(`action=retry outcome=invalid id=${id} actual=${row?.status ?? 'missing'}`);
    return new Response('Solicitud inválida.', { status: 400 });
  }
  const guardado = parseApplyTarget(row.apply_target);
  let targets = guardado.targets.map(asResolved).filter((t): t is { instance: string; player: string; bedrock: boolean } => !!t);
  let mundos = guardado.mundos;
  if (targets.length === 0 && mundos.length > 0) {
    const re = buildTargets(mundos, row.nick);
    targets = re.targets;
    if (re.unknownBackends.length > 0 || re.invalidNames.length > 0) {
      setApplyOutcome(id, 'apply-error', serializeApplyTarget(targets, mundos));
      const motivos: string[] = [];
      if (re.unknownBackends.length > 0) motivos.push(`Backend sin instancia: ${re.unknownBackends.join(', ')}`);
      if (re.invalidNames.length > 0) motivos.push(`Nombre inválido para el comando: ${re.invalidNames.join(', ')}`);
      setNote(id, `Apply: apply-error (${motivos.join(' · ')})`);
      logAdmin(`action=retry outcome=apply-error id=${id} nick=${row.nick} reason=preflight detail=${[...re.unknownBackends, ...re.invalidNames].join(',')}`);
      return new Response(null, { status: 303, headers: { Location: '/admin/' } });
    }
  }
  if (targets.length === 0) {
    setApplyOutcome(id, 'apply-error', serializeApplyTarget(targets, mundos));
    logAdmin(`action=retry outcome=apply-error id=${id} nick=${row.nick} reason=no-targets`);
    return new Response(null, { status: 303, headers: { Location: '/admin/' } });
  }
  const r = await applyAll(targets);
  setApplyOutcome(id, r.state, serializeApplyTarget(targets, mundos));
  if (r.state !== 'applied') {
    setNote(id, `Apply: ${r.state}${r.detail ? ` (${r.detail})` : ''}`);
  }
  logAdmin(`action=retry outcome=${r.state} id=${id} nick=${row.nick} targets=${targets.length}${r.detail ? ` detail=${r.detail.slice(0, 120)}` : ''}`);
  return new Response(null, {
    status: 303,
    headers: { Location: '/admin/' },
  });
};
