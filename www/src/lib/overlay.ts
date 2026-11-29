// Token del overlay de OBS (fail closed: sin var no hay acceso).
import crypto from 'node:crypto';
import { OVERLAY_TOKEN } from 'astro:env/server';

export function overlayTokenOk(token: string | null | undefined): boolean {
  const esperado = OVERLAY_TOKEN ?? '';
  if (!esperado || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
