// Llamadas al applier del host (whitelist-applier change).
// El admin aprueba → esto aplica in-game vía POST /apply.
// Sin secretos en el código: URL + token vienen de env (solo plane admin).
import type { ApplyState } from './db';
import { APPLIER_TOKEN, APPLIER_URL } from 'astro:env/server';

// backend (www) → instance: el mapa vive en apply-store.ts (puro, testeable).
// El transporte del applier es RCON: instancia → puerto en
// server/scripts/rcon.map (host). Las sesiones tmux viven en instances.map.

export interface ApplyTarget {
  instance: string;
  player: string;
  bedrock: boolean;
}

export {
  asResolved,
  buildTargets,
  consolePlayer,
  parseApplyTarget,
  serializeApplyTarget,
} from './apply-store';
export type { ParsedMundos, ResolvedTarget, StoredApplyTarget } from './apply-store';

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
