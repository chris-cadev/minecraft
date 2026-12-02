// Forma persistida de `apply_target` (columna TEXT en requests).
// Módulo puro: sin `astro:env`, importable desde tests node puros,
// endpoints Astro y componentes.
export interface ApplyTargetLike {
  instance?: string;
  player?: string;
  bedrock?: boolean;
}

/** Target bien formado, listo para enviar al applier. */
export interface ResolvedTarget {
  instance: string;
  player: string;
  bedrock: boolean;
}

/** Valida una entrada leída de DB (forma legada o manipulada): undefined si no sirve. */
export function asResolved(t: ApplyTargetLike): ResolvedTarget | undefined {
  if (typeof t.instance !== 'string' || !t.instance) return undefined;
  if (typeof t.player !== 'string' || !t.player) return undefined;
  if (typeof t.bedrock !== 'boolean') return undefined;
  return { instance: t.instance, player: t.player, bedrock: t.bedrock };
}

export interface StoredApplyTarget {
  v: 1;
  targets: ApplyTargetLike[];
  /** Mundos crudos `"backend:edition"` tal como llegaron del form: permite al retry re-resolver con el mapa vigente tras un fix de config. */
  mundos: string[];
}

/** Serializa lo intentado: targets resueltos + mundos crudos. Nunca devuelve null. */
export function serializeApplyTarget(targets: ApplyTargetLike[], mundos: string[]): string {
  const doc: StoredApplyTarget = { v: 1, targets, mundos };
  return JSON.stringify(doc);
}

/**
 * Lee `apply_target` en forma nueva (`{v:1, targets, mundos}`) o legada
 * (array de targets). Nunca lanza: lo ilegible es `{targets: [], mundos: []}`.
 */
export function parseApplyTarget(raw: string | null): { targets: ApplyTargetLike[]; mundos: string[] } {
  if (!raw) return { targets: [], mundos: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return { targets: parsed as ApplyTargetLike[], mundos: [] };
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as { targets?: unknown; mundos?: unknown };
      return {
        targets: Array.isArray(obj.targets) ? (obj.targets as ApplyTargetLike[]) : [],
        mundos: Array.isArray(obj.mundos)
          ? (obj.mundos as unknown[]).filter((m): m is string => typeof m === 'string')
          : [],
      };
    }
  } catch {
    /* cae a vacío */
  }
  return { targets: [], mundos: [] };
}

// backend (www) → instance (contrato con whitelist-hot-reload).
const BACKEND_INSTANCE: Record<string, string> = {
  principal: 'survival',
  creativo: 'creative',
};

export interface ParsedMundos {
  targets: ResolvedTarget[];
  unknownBackends: string[];
  /** Nicks que ningún comando acepta (ni Java estricto ni gamertag Bedrock). */
  invalidNames: string[];
}

// Nombres aceptados por cada lista (espejo de server/scripts/applier.py
// y server/scripts/whitelist.sh is_java_name): Java estricto va a la
// vanilla `whitelist`, lo demás es gamertag Bedrock para `fwhitelist`.
const JAVA_RE = /^[A-Za-z0-9_]{3,16}$/;
const BEDROCK_RE = /^[A-Za-z0-9 _-]{1,32}$/;

/**
 * Contrato de resolución Java vs Bedrock (compartido con
 * server/scripts/applier.py y server/scripts/whitelist.sh):
 * `mundos` es `"backend:edition"` (checkboxes del admin); `backend`
 * se traduce con BACKEND_INSTANCE y lo desconocido se reporta sin
 * tumbar lo resuelto. Nombre para consola: Floodgate sin el `.`
 * inicial y entrecomillado cuando lleva espacios.
 */
export function consolePlayer(nick: string, bedrock: boolean): string {
  const base = bedrock ? nick.trim().replace(/^\./, '') : nick.trim();
  return base.includes(' ') ? `"${base}"` : base;
}

/** "backend:edition" (checkboxes del admin) → targets del applier. */
export function buildTargets(mundos: string[], nick: string): ParsedMundos {
  const seen = new Set<string>();
  const targets: ResolvedTarget[] = [];
  const unknownBackends: string[] = [];
  const invalidNames: string[] = [];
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
    const bedrock = edition === 'bedrock';
    const player = consolePlayer(nick, bedrock);
    const desnudo = player.replace(/^"|"$/g, '');
    const ok = bedrock ? BEDROCK_RE.test(desnudo) : JAVA_RE.test(desnudo);
    if (!ok) {
      if (!invalidNames.includes(nick)) invalidNames.push(nick);
      continue;
    }
    const key = `${instance}|${bedrock}`;
    if (seen.has(key)) continue;
    seen.add(key);
    targets.push({ instance, player, bedrock });
  }
  return { targets, unknownBackends, invalidNames };
}
