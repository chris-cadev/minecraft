// Llamadas al applier del host (whitelist-applier change).
// El admin aprueba → esto aplica in-game vía POST /apply.
// Sin secretos en el código: URL + token vienen de env (solo plane admin).
import type { ApplyState } from './db';
import { APPLIER_TOKEN, APPLIER_URL } from 'astro:env/server';

// backend (www) → instance (contrato con whitelist-hot-reload).
// La instancia → sesión tmux vive en server/scripts/instances.map (host).
const BACKEND_INSTANCE: Record<string, string> = {
  principal: 'survival',
  creativo: 'creative',
};

export interface ApplyTarget {
  instance: string;
  player: string;
  bedrock: boolean;
}

export interface ParsedMundos {
  targets: ApplyTarget[];
  unknownBackends: string[];
}

/** "backend:edition" (checkboxes del admin) → targets del applier. */
export function buildTargets(mundos: string[], nick: string): ParsedMundos {
  const seen = new Set<string>();
  const targets: ApplyTarget[] = [];
  const unknownBackends: string[] = [];
  for (const m of mundos) {
    const i = m.indexOf(':');
    if (i < 0) continue;
    const backend = m.slice(0, i).trim();
    const edition = m.slice(i + 1).trim().toLowerCase();
    const instance = BACKEND_INSTANCE[backend];
    if (!instance) {
      if (backend && !unknownBackends.includes(backend)) unknownBackends.push(backend);
      continue;
    }
    const key = `${instance}|${edition === 'bedrock'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({ instance, player: nick, bedrock: edition === 'bedrock' });
  }
  return { targets, unknownBackends };
}

export function applierConfig(): { url: string; token: string } {
  return {
    url: APPLIER_URL || 'http://127.0.0.1:18080',
    token: APPLIER_TOKEN || '',
  };
}

export interface ApplyResult {
  state: ApplyState;
  detail?: string;
}

export async function callApplier(target: ApplyTarget): Promise<ApplyResult> {
  const { url, token } = applierConfig();
  if (!token) return { state: 'apply-error', detail: 'sin APPLIER_TOKEN en el admin' };
  let res: Response;
  try {
    res = await fetch(`${url}/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(target),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return { state: 'apply-error', detail: 'applier inalcanzable' };
  }
  if (res.status === 401 || res.status === 403) {
    return { state: 'apply-error', detail: 'token rechazado por el applier' };
  }
  if (!res.ok) {
    return { state: 'apply-error', detail: `applier respondió ${res.status}` };
  }
  let data: { ok?: boolean; state?: string };
  try {
    data = (await res.json()) as { ok?: boolean; state?: string };
  } catch {
    return { state: 'apply-error', detail: 'respuesta inválida del applier' };
  }
  if (data?.ok === true) return { state: 'applied' };
  if (data?.state === 'instance-down') return { state: 'instance-down' };
  return { state: 'apply-error', detail: `applier: ${data?.state ?? 'error'}` };
}

export async function applyAll(targets: ApplyTarget[]): Promise<ApplyResult> {
  if (targets.length === 0) return { state: 'apply-error', detail: 'sin destinos' };
  let worst: ApplyResult = { state: 'applied' };
  for (const t of targets) {
    const r = await callApplier(t);
    if (r.state === 'apply-error') return r;
    if (r.state === 'instance-down') worst = r;
  }
  return worst;
}
