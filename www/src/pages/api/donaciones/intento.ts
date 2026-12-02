import type { APIRoute } from 'astro';
import { STRIPE_DONATE_URL, DONACIONES_MES } from 'astro:env/server';
import { loadDonaciones, validarIntentoDonacion, crearIntentoDonacion } from '../../../lib/donaciones';

// Crea el intento pendiente y manda al checkout con el token como
// `client_reference_id` (lo que Stripe graba y muestra en el Dashboard).
// Sin JS funciona: es un form normal con 303, igual que la whitelist.
// Idempotente por `__llave`: doble-clic con la misma llave reus el mismo
// token en vez de crear gemelos `pending`.
// Errores con PRG a /donar (con estilos, valores preservados, role=alert).
export const POST: APIRoute = async ({ request }) => {
  const donar = loadDonaciones({ url: STRIPE_DONATE_URL, mes: DONACIONES_MES });
  if (!donar.visible) {
    return new Response(null, { status: 303, headers: { Location: '/donar' } });
  }
  const form = await request.formData();
  const validado = validarIntentoDonacion({
    nick: (form.get('nick') ?? '').toString(),
    mensaje: (form.get('mensaje') ?? '').toString(),
  });
  if (!validado.ok) {
    const hayNick = validado.errores.some((e) => e.toLowerCase().includes('nick'));
    const hayMensaje = validado.errores.some((e) => e.toLowerCase().includes('mensaje'));
    const codigo = hayNick && hayMensaje ? 'ambos' : hayNick ? 'nick' : 'mensaje';
    const q = new URLSearchParams({
      error: codigo,
      nick: validado.nick.slice(0, 32),
      mensaje: validado.mensaje.slice(0, 80),
    });
    return new Response(null, { status: 303, headers: { Location: `/donar?${q.toString()}` } });
  }
  const visible = true;
  const montoVisible = (form.get('monto') ?? '').toString() === '1';
  const intento = crearIntentoDonacion({
    nick: validado.nick,
    mensaje: validado.mensaje,
    visible,
    montoVisible,
    mes: donar.mes,
    llave: (form.get('__llave') ?? '').toString(),
  });
  const sep = donar.donateUrl.includes('?') ? '&' : '?';
  return new Response(null, {
    status: 303,
    headers: { Location: `${donar.donateUrl}${sep}client_reference_id=${intento.token}` },
  });
};
