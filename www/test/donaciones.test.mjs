// Contrato env del botón donar: URL válida, defaults y empty-state.
// Uso: node test/donaciones.test.mjs  (puro, sin DB ni navegador)
import assert from 'node:assert';
import { loadDonaciones } from '../src/lib/donaciones.ts';

const mesActual = new Date().toISOString().slice(0, 7);

// URL válida → visible con href exacto y meta/mes dados.
let d = loadDonaciones({ url: 'https://buy.stripe.com/test123', meta: '200', mes: '2026-12' });
assert.equal(d.visible, true, 'URL buy.stripe.com válida debe ser visible');
assert.equal(d.donateUrl, 'https://buy.stripe.com/test123', 'href debe ser exactamente la URL');
assert.equal(d.meta, 200, 'meta dada debe respetarse');
assert.equal(d.mes, '2026-12', 'mes dado debe respetarse');

// Variante donate.stripe.com también vale; espacios se recortan.
d = loadDonaciones({ url: '  https://donate.stripe.com/abc  ', meta: '100', mes: '2026-11' });
assert.equal(d.visible, true, 'URL donate.stripe.com válida debe ser visible');
assert.equal(d.donateUrl, 'https://donate.stripe.com/abc', 'URL debe recortarse');

// Vacía o ausente → sin botón (empty-state), con defaults.
d = loadDonaciones({ url: '', meta: '', mes: '' });
assert.equal(d.visible, false, 'URL vacía debe ocultar el botón');
assert.equal(d.donateUrl, '', 'sin URL no hay href');
assert.equal(d.meta, 200, 'meta por defecto 200');
assert.equal(d.mes, mesActual, 'mes por defecto es el mes en curso');
d = loadDonaciones({});
assert.equal(d.visible, false, 'sin env debe ocultar el botón');

// URL no-Stripe o http → se trata como vacía (no redirige fuera de Stripe).
for (const mala of ['https://paypal.me/alguien/100', 'http://buy.stripe.com/x', 'https://evil-buy.stripe.com/x', 'notaurl']) {
  d = loadDonaciones({ url: mala });
  assert.equal(d.visible, false, `URL inválida debe ocultar el botón: ${mala}`);
}

// Meta no numérica o <= 0 → 200; decimales se truncan.
assert.equal(loadDonaciones({ url: 'https://buy.stripe.com/x', meta: 'mucho' }).meta, 200, 'meta no numérica → 200');
assert.equal(loadDonaciones({ url: 'https://buy.stripe.com/x', meta: '-5' }).meta, 200, 'meta negativa → 200');
assert.equal(loadDonaciones({ url: 'https://buy.stripe.com/x', meta: '99.9' }).meta, 99, 'meta decimal se trunca');

// Mes inválido → mes en curso; mes válido se respeta.
assert.equal(loadDonaciones({ mes: 'diciembre' }).mes, mesActual, 'mes inválido → mes en curso');
assert.equal(loadDonaciones({ mes: '2026-13' }).mes, mesActual, 'mes 13 → mes en curso');
assert.equal(loadDonaciones({ mes: '2027-01' }).mes, '2027-01', 'mes válido se respeta');

console.log('donaciones.test.mjs: OK (URL válida/empty-state, defaults meta/mes, sin secretos)');
