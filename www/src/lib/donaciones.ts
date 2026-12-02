// Donación vía Stripe Payment Link (env, leído por request).
// Sin URL válida → visible=false (sin botón): el landing oculta la sección
// y la página sigue 200. Solo etiqueta meta/mes, nunca recaudado.
//
// Flujo con intento (cambio add-donations-intent-webhook): el form crea un
// intento `pending` con token opaco y redirige al Payment Link con
// `?client_reference_id={token}`. El webhook concilia por ese token y la
// barra pública solo suma/lista `paid` + visibles.
import crypto from 'node:crypto';
import {
  createDonationIntent,
  getDonationByToken,
  markDonationPaid,
  sumDonationsMes,
  listDonationsMes,
  type Donacion,
} from './db.ts';

const URL_RE = /^https:\/\/(buy|donate)\.stripe\.com\/.+/;
const MES_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface DatosDonar {
  donateUrl: string;
  meta: number;
  mes: string;
  visible: boolean;
}

export function loadDonaciones(raw?: {
  url?: string | undefined;
  meta?: string | undefined;
  mes?: string | undefined;
}): DatosDonar {
  const url = (raw?.url ?? '').trim();
  const visible = URL_RE.test(url);
  const metaNum = Number((raw?.meta ?? '').trim());
  const meta = Number.isFinite(metaNum) && metaNum > 0 ? Math.floor(metaNum) : 200;
  const mesRaw = (raw?.mes ?? '').trim();
  const mes = MES_RE.test(mesRaw) ? mesRaw : new Date().toISOString().slice(0, 7);
  return { donateUrl: visible ? url : '', meta, mes, visible };
}

/** Token opaco por intento: válido para `client_reference_id` (letras, números, _). */
export function nuevoTokenDonacion(): string {
  return `don_${crypto.randomBytes(9).toString('hex')}`;
}

/** Llave de idempotencia: es un token con el mismo formato, pregenerado en el GET. */
export function esLlaveDonacionValida(llave: unknown): llave is string {
  return typeof llave === 'string' && /^don_[0-9a-f]{18}$/.test(llave);
}

export interface IntentoValidado {
  ok: boolean;
  errores: string[];
  nick: string;
  mensaje: string;
}

/** Valida el form de donar: nick real (Bedrock admite espacios), mensaje ≤80. Puro, testeable. */
export function validarIntentoDonacion(raw: { nick?: string; mensaje?: string }): IntentoValidado {
  const errores: string[] = [];
  const nick = (raw.nick ?? '').trim().replace(/\s+/g, ' ');
  if (nick.length < 1) errores.push('Escribe tu nick para agradecerte en la barra.');
  if (nick.length > 32) errores.push('El nick es muy largo (máx 32 caracteres).');
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(nick)) errores.push('El nick trae caracteres no válidos.');
  const mensaje = (raw.mensaje ?? '').trim().replace(/\s+/g, ' ');
  if (mensaje.length > 80) errores.push('El mensaje es muy largo (máx 80 caracteres).');
  return { ok: errores.length === 0, errores, nick, mensaje };
}

/** Crea el intento `pending` del mes dado y devuelve la fila (para el redirect con su token).
 * Si `llave` es válida se reusa como token: el reintento con la misma llave
 * devuelve la fila existente sin crear gemelos (doble-clic / refresh). */
export function crearIntentoDonacion(
  input: { nick: string; mensaje?: string; visible?: boolean; montoVisible?: boolean; mes: string; llave?: string },
  ruta?: string,
): Donacion {
  const llave = esLlaveDonacionValida(input.llave) ? input.llave : undefined;
  if (llave) {
    try {
      return createDonationIntent(
        { token: llave, nick: input.nick, mes: input.mes, mensaje: input.mensaje, visible: input.visible, montoVisible: input.montoVisible },
        ruta,
      );
    } catch {
      // Token ya existe (doble POST misma llave): reusar el intento original.
      const existente = getDonationByToken(llave, ruta);
      if (existente) return existente;
    }
  }
  return createDonationIntent(
    { token: nuevoTokenDonacion(), nick: input.nick, mes: input.mes, mensaje: input.mensaje, visible: input.visible, montoVisible: input.montoVisible },
    ruta,
  );
}

/**
 * Concilia un pago de Stripe: idempotente por `stripe_session_id`.
 * Solo marca `paid` si el pago está cobrado (`cobrado=true`); OXXO/SPEI
 * pendientes devuelven la fila sin cambios y no suman.
 */
export function conciliarPagoDonacion(
  input: { token?: string; sessionId: string; amount: number; currency?: string | null; cobrado: boolean },
  ruta?: string,
): Donacion | undefined {
  if (!input.cobrado) return undefined;
  return markDonationPaid(
    { token: input.token, sessionId: input.sessionId, amount: input.amount, currency: input.currency },
    ruta,
  );
}

export type EstadoBarra = 'vacio' | 'parcial' | 'cubierto';

export interface ResumenMes {
  recaudado: number;
  meta: number;
  mes: string;
  estado: EstadoBarra;
  donadores: Donacion[];
}

/** Lo que la barra pública necesita: suma (paid sumen, ocultos incluidos), estado y lista visible. */
export function resumenMesDonaciones(mes: string, meta: number, ruta?: string): ResumenMes {
  const recaudado = sumDonationsMes(mes, ruta);
  const donadores = listDonationsMes(mes, 10, ruta);
  const estado: EstadoBarra = recaudado <= 0 ? 'vacio' : recaudado >= meta ? 'cubierto' : 'parcial';
  return { recaudado, meta, mes, estado, donadores };
}
