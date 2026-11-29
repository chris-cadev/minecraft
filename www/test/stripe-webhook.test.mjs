// Webhook Stripe: firma válida/inválida, completados, diferidos e ignorados.
// Uso: node test/stripe-webhook.test.mjs  (puro, sin DB ni red)
import assert from 'node:assert';
import crypto from 'node:crypto';
import { verificarFirmaStripe, extraerSesionCheckout } from '../src/lib/stripe-webhook.ts';

const SECRETO = 'whsec_prueba123';

function firmar(payload, secreto, t) {
  const v1 = crypto.createHmac('sha256', secreto).update(`${t}.${payload}`, 'utf8').digest('hex');
  return `t=${t},v1=${v1}`;
}

const ahora = Math.floor(Date.now() / 1000);
const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });

// Firma válida pasa.
let r = verificarFirmaStripe(payload, firmar(payload, SECRETO, ahora), SECRETO, ahora);
assert.ok(r.ok, 'firma válida debe pasar');

// Secreto distinto no pasa y no escribe nada (el route responde 400 antes).
r = verificarFirmaStripe(payload, firmar(payload, SECRETO, ahora), 'whsec_otro', ahora);
assert.ok(!r.ok, 'firma con otro secreto debe fallar');

// Payload alterado no pasa.
r = verificarFirmaStripe(payload + 'x', firmar(payload, SECRETO, ahora), SECRETO, ahora);
assert.ok(!r.ok, 'payload alterado debe fallar');

// Timestamp viejo se rechaza (anti-replay).
r = verificarFirmaStripe(payload, firmar(payload, SECRETO, ahora - 9999), SECRETO, ahora);
assert.ok(!r.ok, 'timestamp fuera de tolerancia debe fallar');

// Sin cabecera o sin secreto → 400 en el route, sin tocar DB.
assert.ok(!verificarFirmaStripe(payload, null, SECRETO, ahora).ok, 'sin cabecera debe fallar');
assert.ok(!verificarFirmaStripe(payload, firmar(payload, SECRETO, ahora), '', ahora).ok, 'sin secreto debe fallar');

// Completed pagado con token se concilia.
let ev = extraerSesionCheckout({
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_1', payment_status: 'paid', amount_total: 10000, currency: 'mxn', client_reference_id: 'don_abc' } },
});
assert.equal(ev?.tipo, 'completed');
assert.equal(ev.amount, 100, 'centavos a pesos');

// Completed sin fondos (OXXO recién creado) se ignora.
ev = extraerSesionCheckout({
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_2', payment_status: 'unpaid', amount_total: 10000, client_reference_id: 'don_abc' } },
});
assert.equal(ev?.tipo, 'ignorar', 'completed unpaid (OXXO) se ignora');

// Async confirma el diferido.
ev = extraerSesionCheckout({
  type: 'checkout.session.async_payment_succeeded',
  data: { object: { id: 'cs_2', amount_total: 10000, currency: 'mxn', client_reference_id: 'don_abc' } },
});
assert.equal(ev?.tipo, 'async_ok');

// Evento desconocido y payload roto se ignoran sin romper.
ev = extraerSesionCheckout({ type: 'customer.created', data: { object: { id: 'cu_1' } } });
assert.equal(ev?.tipo, 'ignorar');
assert.equal(extraerSesionCheckout(null), null);
assert.equal(extraerSesionCheckout({ type: 42 }), null);

console.log('stripe-webhook.test.mjs: OK (firma válida/inválida, paid, diferidos, ignorados)');
