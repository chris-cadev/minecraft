import type { APIRoute } from 'astro';
import { STRIPE_WEBHOOK_SECRET } from 'astro:env/server';
import { verificarFirmaStripe, extraerSesionCheckout } from '../../../lib/stripe-webhook';
import { conciliarPagoDonacion } from '../../../lib/donaciones';

// Concilia donaciones desde Stripe. Sin firma válida no se escribe nada.
// Responde 2xx a eventos ignorados para que Stripe no reintente.
export const POST: APIRoute = async ({ request }) => {
  if (!STRIPE_WEBHOOK_SECRET) {
    return new Response('Webhook no configurado.', { status: 503 });
  }
  const raw = await request.text();
  const firma = verificarFirmaStripe(raw, request.headers.get('stripe-signature'), STRIPE_WEBHOOK_SECRET);
  if (!firma.ok) {
    return new Response('Firma inválida.', { status: 400 });
  }
  let evento: unknown;
  try {
    evento = JSON.parse(raw);
  } catch {
    return new Response('Evento inválido.', { status: 400 });
  }
  const sesion = extraerSesionCheckout(evento);
  if (!sesion || sesion.tipo === 'ignorar') {
    return new Response('Ignorado.', { status: 200 });
  }
  conciliarPagoDonacion({
    token: sesion.token,
    sessionId: sesion.sessionId,
    amount: sesion.amount,
    currency: sesion.currency,
    cobrado: true,
  });
  return new Response('OK.', { status: 200 });
};
