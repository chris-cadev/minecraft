import type { APIRoute } from 'astro';
import { marcarDonacionManual, setDonationVisible, createDonationIntent } from '../../../lib/db';
import { loadDonaciones, nuevoTokenDonacion } from '../../../lib/donaciones';
import { DONACIONES_MES } from 'astro:env/server';

// Back-office de donaciones (tras Basic Auth del middleware).
// Acciones: marcar (pending→paid con monto+referencia del Dashboard),
// ocultar/mostrar (sale de la lista pública, el monto sigue sumando),
// registrar (pago visto en Dashboard sin intento previo).
export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const accion = (form.get('accion') ?? '').toString();
  const id = Number((form.get('id') ?? '').toString());
  const mes = loadDonaciones({ mes: DONACIONES_MES }).mes;

  if (accion === 'ocultar' || accion === 'mostrar') {
    if (!Number.isInteger(id) || id <= 0) return new Response('Donación inválida.', { status: 400 });
    setDonationVisible(id, accion === 'mostrar');
  } else if (accion === 'marcar') {
    if (!Number.isInteger(id) || id <= 0) return new Response('Donación inválida.', { status: 400 });
    const monto = Math.floor(Number((form.get('monto') ?? '').toString()));
    const referencia = (form.get('referencia') ?? '').toString().trim();
    if (!Number.isFinite(monto) || monto <= 0) return new Response('Monto inválido.', { status: 400 });
    const row = marcarDonacionManual(id, monto, referencia || null);
    if (!row) return new Response('Donación inválida o ya conciliada.', { status: 400 });
  } else if (accion === 'registrar') {
    const nick = (form.get('nick') ?? '').toString().trim().replace(/\s+/g, ' ');
    const monto = Math.floor(Number((form.get('monto') ?? '').toString()));
    const referencia = (form.get('referencia') ?? '').toString().trim();
    if (nick.length < 1 || nick.length > 32 || !Number.isFinite(monto) || monto <= 0) {
      return new Response('Nick y monto válidos requeridos.', { status: 400 });
    }
    const token = (referencia || '').startsWith('don_') ? referencia : nuevoTokenDonacion();
    const creada = createDonationIntent({ token, nick, mes, mensaje: '', visible: true });
    const row = marcarDonacionManual(creada.id, monto, token);
    if (!row) return new Response('No se pudo registrar.', { status: 400 });
  } else {
    return new Response('Acción inválida.', { status: 400 });
  }
  return new Response(null, { status: 303, headers: { Location: '/admin/' } });
};
