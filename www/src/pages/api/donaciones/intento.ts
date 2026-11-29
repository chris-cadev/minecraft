import type { APIRoute } from 'astro';
import { STRIPE_DONATE_URL, DONACIONES_MES } from 'astro:env/server';
import { loadDonaciones, validarIntentoDonacion, crearIntentoDonacion } from '../../../lib/donaciones';

// Crea el intento pendiente y manda al checkout con el token como
// `client_reference_id` (lo que Stripe graba y muestra en el Dashboard).
// Sin JS funciona: es un form normal con 303, igual que la whitelist.
export const POST: APIRoute = async ({ request }) => {
  const donar = loadDonaciones({ url: STRIPE_DONATE_URL, mes: DONACIONES_MES });
  if (!donar.visible) {
    return new Response('Donaciones no disponibles por ahora.', { status: 400 });
  }
  const form = await request.formData();
  const validado = validarIntentoDonacion({
    nick: (form.get('nick') ?? '').toString(),
    mensaje: (form.get('mensaje') ?? '').toString(),
  });
  if (!validado.ok) {
    return new Response(validado.errores.join(' '), { status: 400 });
  }
  const visible = true;
  const montoVisible = (form.get('monto') ?? '').toString() === '1';
  const intento = crearIntentoDonacion({
    nick: validado.nick,
    mensaje: validado.mensaje,
    visible,
    montoVisible,
    mes: donar.mes,
  });
  const sep = donar.donateUrl.includes('?') ? '&' : '?';
  return new Response(null, {
    status: 303,
    headers: { Location: `${donar.donateUrl}${sep}client_reference_id=${intento.token}` },
  });
};
