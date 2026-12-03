// Test del endpoint público de resumen de donaciones (cambio www-preact-lazy).
// Verifica que el JSON trae los mismos números que el SSR de la barra:
// paid suma, pendiente no suma ni lista, oculto suma pero no lista, y los
// montos ocultos viajan como null. DB temporal, sin red.
// Uso: node test/donaciones-resumen.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GET } from '../src/pages/api/donaciones/resumen.ts';
import { closeDb, createDonationIntent, markDonationPaid, setDonationVisible } from '../src/lib/db.ts';
import { loadDonaciones, resumenMesDonaciones } from '../src/lib/donaciones.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-donaciones-resumen-'));
process.env.DB_PATH = path.join(tmp, 'whitelist.db');
process.env.DONACIONES_MES = '2026-11';
process.env.DONACIONES_META = '200';
process.env.STRIPE_DONATE_URL = 'https://donate.stripe.com/test_resumen';

// paid visible con monto + paid con monto oculto + paid invisible + pending.
createDonationIntent({ token: 'don_aaa111', nick: 'Compa A', mes: '2026-11', mensaje: 'Arre', visible: true, montoVisible: true });
markDonationPaid({ token: 'don_aaa111', sessionId: 'cs_r1', amount: 100, currency: 'mxn' });
createDonationIntent({ token: 'don_bbb222', nick: 'Compa B', mes: '2026-11', mensaje: '', visible: true, montoVisible: false });
markDonationPaid({ token: 'don_bbb222', sessionId: 'cs_r2', amount: 50, currency: 'mxn' });
const oculta = createDonationIntent({ token: 'don_ccc333', nick: 'Anon', mes: '2026-11', mensaje: '', visible: true });
markDonationPaid({ token: 'don_ccc333', sessionId: 'cs_r3', amount: 25, currency: 'mxn' });
setDonationVisible(oculta.id, false);
createDonationIntent({ token: 'don_ddd444', nick: 'Pendiente', mes: '2026-11', mensaje: '', visible: true });

const res = await GET({} /* sin request: el resumen no depende de él */);
assert.equal(res.status, 200);
assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');
assert.equal(res.headers.get('cache-control'), 'public, max-age=60');
const json = await res.json();

// Mismos números que el SSR de hoy.
const donar = loadDonaciones({ url: process.env.STRIPE_DONATE_URL, meta: '200', mes: '2026-11' });
const barra = resumenMesDonaciones(donar.mes, donar.meta);
assert.equal(json.meta, barra.meta);
assert.equal(json.mes, barra.mes);
assert.equal(json.recaudado, barra.recaudado);
assert.equal(json.recaudado, 175, '100 + 50 + 25 (la pendiente no suma)');
assert.equal(json.estado, 'parcial');
assert.equal(json.donadores.length, 2, 'visible + monto-oculto; invisible y pendiente no listan');
assert.equal(json.donadores[0].nick, 'Compa B');
assert.equal(json.donadores[0].monto, null, 'monto oculto viaja como null');
assert.equal(json.donadores[1].nick, 'Compa A');
assert.equal(json.donadores[1].monto, 100);
assert.equal(json.donadores[0].fecha.length, 10, 'fecha YYYY-MM-DD');
assert.ok(!/pendiente|anon/i.test(JSON.stringify(json.donadores)), 'ni pendientes ni invisibles');

// Sin URL válida la sección se oculta (la isla no se monta, pero el endpoint no miente).
delete process.env.STRIPE_DONATE_URL;
const res2 = await GET({});
assert.equal((await res2.json()).visible, false);

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('donaciones-resumen.test.mjs: OK (mismos números que el SSR, pending/ocultos correctos)');
