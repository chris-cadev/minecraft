// Verificación de webhooks de Stripe sin SDK (solo node:crypto).
// Esquema Stripe: header `t=...,v1=...`, firmado = `${t}.${rawBody}` con
// HMAC-SHA256 del `whsec_...`, comparado en tiempo constante. Puro, testeable.
import crypto from 'node:crypto';

const TOLERANCIA_SEG = 300;

export interface FirmaResultado {
  ok: boolean;
  motivo?: string;
}

/** Verifica la firma `Stripe-Signature`. Nunca loguees el secreto ni el raw body. */
export function verificarFirmaStripe(
  rawBody: string,
  cabecera: string | null,
  secreto: string,
  ahoraSeg = Math.floor(Date.now() / 1000),
): FirmaResultado {
  if (!secreto) return { ok: false, motivo: 'sin secreto configurado' };
  if (!cabecera) return { ok: false, motivo: 'sin cabecera de firma' };
  const partes = Object.fromEntries(
    cabecera
      .split(',')
      .map((p) => p.trim().split('='))
      .filter((p) => p.length === 2),
  );
  const t = Number(partes['t']);
  const v1 = partes['v1'];
  if (!Number.isFinite(t) || !v1) return { ok: false, motivo: 'cabecera malformada' };
  if (Math.abs(ahoraSeg - t) > TOLERANCIA_SEG) return { ok: false, motivo: 'timestamp fuera de tolerancia' };
  const esperada = crypto.createHmac('sha256', secreto).update(`${t}.${rawBody}`, 'utf8').digest('hex');
  const a = Buffer.from(v1);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, motivo: 'firma inválida' };
  }
  return { ok: true };
}

export type EventoCheckout =
  | { tipo: 'completed' | 'async_ok'; sessionId: string; token: string; amount: number; currency: string | null }
  | { tipo: 'ignorar'; motivo: string };

/**
 * Extrae lo que nos importa del evento. `amount_total` viene en centavos.
 * `cobrado=true` solo si hay fondos: completed+paid o async_payment_succeeded.
 */
export function extraerSesionCheckout(evento: unknown): EventoCheckout | null {
  if (typeof evento !== 'object' || evento === null) return null;
  const e = evento as { type?: unknown; data?: { object?: unknown } };
  if (typeof e.type !== 'string') return null;
  const obj = e.data?.object as
    | { id?: unknown; payment_status?: unknown; amount_total?: unknown; currency?: unknown; client_reference_id?: unknown }
    | undefined;
  if (typeof obj !== 'object' || obj === null || typeof obj.id !== 'string') return null;
  const token = typeof obj.client_reference_id === 'string' ? obj.client_reference_id : '';
  const amount =
    typeof obj.amount_total === 'number' && Number.isFinite(obj.amount_total) ? obj.amount_total / 100 : NaN;
  if (e.type === 'checkout.session.completed') {
    if (obj.payment_status !== 'paid' || !token || Number.isNaN(amount)) {
      return { tipo: 'ignorar', motivo: 'completed sin fondos o sin token' };
    }
    return { tipo: 'completed', sessionId: obj.id, token, amount, currency: typeof obj.currency === 'string' ? obj.currency : null };
  }
  if (e.type === 'checkout.session.async_payment_succeeded') {
    if (!token || Number.isNaN(amount)) return { tipo: 'ignorar', motivo: 'async sin token o monto' };
    return { tipo: 'async_ok', sessionId: obj.id, token, amount, currency: typeof obj.currency === 'string' ? obj.currency : null };
  }
  return { tipo: 'ignorar', motivo: `evento no manejado: ${e.type}` };
}
