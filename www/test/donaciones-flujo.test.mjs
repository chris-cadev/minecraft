// Flujo de donación: token, validación, resumen por mes e idempotencia.
// Uso: node test/donaciones-flujo.test.mjs  (DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  nuevoTokenDonacion,
  validarIntentoDonacion,
  crearIntentoDonacion,
  conciliarPagoDonacion,
  resumenMesDonaciones,
} from '../src/lib/donaciones.ts';
import { closeDb } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-donflujo-test-'));
const file = path.join(tmp, 'flujo.db');

// Token: charset válido para client_reference_id y único.
const vistos = new Set();
for (let i = 0; i < 50; i++) {
  const t = nuevoTokenDonacion();
  assert.match(t, /^don_[0-9a-f]{18}$/, 'token con formato don_+hex');
  assert.ok(!vistos.has(t), 'token único');
  vistos.add(t);
}

// Validación: nick con espacios vale, vacío y mensaje largo no.
let v = validarIntentoDonacion({ nick: 'El Compa 22', mensaje: 'Arre!' });
assert.ok(v.ok, 'gamertag con espacios vale');
assert.equal(v.nick, 'El Compa 22');
v = validarIntentoDonacion({ nick: '   ', mensaje: '' });
assert.ok(!v.ok && v.errores.length > 0, 'nick vacío no vale');
v = validarIntentoDonacion({ nick: 'Ana', mensaje: 'x'.repeat(81) });
assert.ok(!v.ok, 'mensaje >80 no vale');
v = validarIntentoDonacion({ nick: 'Ana', mensaje: 'x'.repeat(80) });
assert.ok(v.ok, 'mensaje de 80 vale');

// Resumen: vacío → parcial → cubierto; pendientes nunca cuentan.
let r = resumenMesDonaciones('2026-11', 120, file);
assert.equal(r.estado, 'vacio');
assert.equal(r.recaudado, 0);
assert.equal(r.donadores.length, 0);

const a = crearIntentoDonacion({ nick: 'Lucia_7', mensaje: 'Salu2', visible: true, mes: '2026-11' }, file);
r = resumenMesDonaciones('2026-11', 120, file);
assert.equal(r.estado, 'vacio', 'el pending no adelanta la barra');

// OXXO pendiente (cobrado=false) no escribe ni suma.
assert.equal(conciliarPagoDonacion({ token: a.token, sessionId: 'cs_oxxo_1', amount: 200, cobrado: false }, file), undefined);
assert.equal(resumenMesDonaciones('2026-11', 120, file).recaudado, 0, 'OXXO pendiente no suma');

conciliarPagoDonacion({ token: a.token, sessionId: 'cs_1', amount: 100, cobrado: true }, file);
r = resumenMesDonaciones('2026-11', 120, file);
assert.equal(r.estado, 'parcial');
assert.equal(r.recaudado, 100);
assert.equal(r.donadores.length, 1);

// Reintento del webhook no duplica.
conciliarPagoDonacion({ token: a.token, sessionId: 'cs_1', amount: 100, cobrado: true }, file);
assert.equal(resumenMesDonaciones('2026-11', 120, file).recaudado, 100, 'reintento no duplica');

// Cubierto al llegar a la meta.
const b = crearIntentoDonacion({ nick: 'Otro', mes: '2026-11', visible: true }, file);
conciliarPagoDonacion({ token: b.token, sessionId: 'cs_2', amount: 20, cobrado: true }, file);
assert.equal(resumenMesDonaciones('2026-11', 120, file).estado, 'cubierto');

// Idempotencia por llave: doble POST misma __llave = una fila, mismo token.
const llaveDoble = nuevoTokenDonacion();
const d1 = crearIntentoDonacion({ nick: 'Alo.alo', mes: '2026-12', llave: llaveDoble }, file);
const d2 = crearIntentoDonacion({ nick: 'Alo.alo', mes: '2026-12', llave: llaveDoble }, file);
assert.equal(d1.id, d2.id, 'misma llave no duplica intento');
assert.equal(d1.token, llaveDoble, 'llave se reusa como token');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('donaciones-flujo.test.mjs: OK (token, validación, resumen, idempotencia, diferidos)');
