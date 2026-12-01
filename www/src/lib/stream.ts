// Canal de Twitch desde TWITCH_CHANNEL (env, leído por request).
// Vacío o inválido → '' (sin directo): el landing oculta la sección y
// /directo muestra el estado offline. Sin fechas quemadas en ningún caso.

const CANAL_RE = /^[A-Za-z0-9_]{4,25}$/;

const HOST_RE = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*$/;

// Parent del embed de Twitch: el host público tal como lo ven los
// navegadores. Vacío o inválido → host del request (desarrollo local y
// degradación segura: nunca tumba la página por un typo en el .env).
export function resolveParent(publicHost: string | undefined, requestHost: string): string {
  const h = (publicHost ?? '').trim().toLowerCase();
  if (h && h.length <= 253 && HOST_RE.test(h)) return h;
  return requestHost;
}

export function loadCanal(raw: string | undefined): string {
  const canal = (raw ?? '').trim().toLowerCase();
  if (!canal) return '';
  if (!CANAL_RE.test(canal)) {
    console.error('[www] TWITCH_CHANNEL inválido (solo letras, números y _):', JSON.stringify(raw));
    return '';
  }
  return canal;
}

export function twitchUrl(canal: string): string {
  return `https://www.twitch.tv/${canal}`;
}
