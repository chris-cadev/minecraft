// Protección de forms públicos sin sesión (harden-whitelist-intake).
// Firma HMAC stateless + honeypot + llave UUID. Puro y testeable:
// el secreto y el tiempo entran por parámetros, nunca se leen aquí.
import crypto from 'node:crypto';

export const NOMBRE_TRAMPA = '__trampa';
export const NOMBRE_FIRMA = '__firma';
export const NOMBRE_LLAVE = '__llave';
export const FIRMA_TTL_SEG = 2 * 60 * 60;

const LLAVE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Llave de idempotencia por render. */
export function nuevaLlaveForm(): string {
  return crypto.randomUUID();
}

export function esLlaveFormValida(llave: unknown): llave is string {
  return typeof llave === 'string' && LLAVE_RE.test(llave);
}

/** Firma `t.hmac(t, secreto)` con SHA-256. */
export function firmarFormulario(ahoraSeg: number, secreto: string): string {
  const t = Math.floor(ahoraSeg).toString();
  const h = crypto.createHmac('sha256', secreto).update(t, 'utf8').digest('hex');
  return `${t}.${h}`;
}

export interface Verificacion {
  ok: boolean;
  motivo?: string;
}

/** Verifica firma vigente (TTL 2h) en tiempo constante. Sin secreto = no exigible. */
export function verificarFirmaFormulario(
  firma: string | null | undefined,
  secreto: string,
  ahoraSeg = Math.floor(Date.now() / 1000),
): Verificacion {
  if (!secreto) return { ok: true };
  if (!firma) return { ok: false, motivo: 'sin firma' };
  const punto = firma.indexOf('.');
  if (punto <= 0) return { ok: false, motivo: 'firma malformada' };
  const t = Number(firma.slice(0, punto));
  const h = firma.slice(punto + 1);
  if (!Number.isFinite(t) || !/^[0-9a-f]{64}$/.test(h)) return { ok: false, motivo: 'firma malformada' };
  if (Math.abs(ahoraSeg - t) > FIRMA_TTL_SEG) return { ok: false, motivo: 'firma expirada' };
  const esperada = crypto.createHmac('sha256', secreto).update(Math.floor(t).toString(), 'utf8').digest('hex');
  const a = Buffer.from(h);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, motivo: 'firma inválida' };
  }
  return { ok: true };
}

/** Honeypot: cualquier contenido = bot. */
export function hayTrampa(valor: unknown): boolean {
  return typeof valor === 'string' && valor.trim().length > 0;
}

export const NOMBRE_CSRF = '__csrf';
export const CSRF_TTL_SEG = 12 * 60 * 60;

/** Token CSRF admin: `t.hmac(user + t, secreto)`. */
export function firmarCsrfAdmin(usuario: string, ahoraSeg: number, secreto: string): string {
  const t = Math.floor(ahoraSeg).toString();
  const h = crypto.createHmac('sha256', secreto).update(`${usuario}\n${t}`, 'utf8').digest('hex');
  return `${t}.${h}`;
}

/** Verifica token CSRF admin en tiempo constante. */
export function verificarCsrfAdmin(
  token: string | null | undefined,
  usuario: string,
  secreto: string,
  ahoraSeg = Math.floor(Date.now() / 1000),
): Verificacion {
  if (!secreto || !usuario) return { ok: false, motivo: 'sin secreto' };
  if (!token) return { ok: false, motivo: 'sin token' };
  const punto = token.indexOf('.');
  if (punto <= 0) return { ok: false, motivo: 'token malformado' };
  const t = Number(token.slice(0, punto));
  const h = token.slice(punto + 1);
  if (!Number.isFinite(t) || !/^[0-9a-f]{64}$/.test(h)) return { ok: false, motivo: 'token malformado' };
  if (Math.abs(ahoraSeg - t) > CSRF_TTL_SEG) return { ok: false, motivo: 'token expirado' };
  const esperada = crypto.createHmac('sha256', secreto).update(`${usuario}\n${Math.floor(t)}`, 'utf8').digest('hex');
  const a = Buffer.from(h);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, motivo: 'token inválido' };
  }
  return { ok: true };
}
