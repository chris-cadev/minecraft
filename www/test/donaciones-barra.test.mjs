// Donaciones: tabla nueva sin romper `requests`, intents pending,
// markPaid idempotente, OXXO pendiente no suma, oculto suma pero no lista.
// Uso: node test/donaciones-barra.test.mjs  (DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getDb,
  closeDb,
  createRequest,
  listRequests,
  createDonationIntent,
  getDonationByToken,
  markDonationPaid,
  sumDonationsMes,
  listDonationsMes,
  listDonationIntents,
  setDonationVisible,
} from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-donaciones-test-'));
const file = path.join(tmp, 'donaciones.db');

getDb(file);

// La tabla vieja sigue intacta.
const r = createRequest({ nick: 'Lucia_7', contacto: 'x' }, file);
assert.equal(listRequests('pending', file).length, 1, 'requests no se rompe');

// Intento pending con gamertag con espacios (Bedrock) se guarda tal cual.
const intento = createDonationIntent({ token: 'don_abc123', nick: 'El Compa 22', mes: '2026-11', mensaje: 'Arre!', visible: true }, file);
assert.equal(intento.estado, 'pending');
assert.equal(intento.nick, 'El Compa 22', 'nick con espacios intacto');
assert.equal(getDonationByToken('don_abc123', file)?.nick, 'El Compa 22');

// Token duplicado no pasa (UNIQUE).
assert.throws(() => createDonationIntent({ token: 'don_abc123', nick: 'Otro', mes: '2026-11' }, file), 'token duplicado debe fallar');

// Pending no suma ni lista.
assert.equal(sumDonationsMes('2026-11', file), 0, 'pending no suma');
assert.equal(listDonationsMes('2026-11', 10, file).length, 0, 'pending no lista');

// Webhook marca paid y es idempotente.
const pagada = markDonationPaid({ token: 'don_abc123', sessionId: 'cs_test_1', amount: 100, currency: 'mxn' }, file);
assert.equal(pagada?.estado, 'paid');
assert.equal(pagada?.monto_pagado, 100);
assert.equal(sumDonationsMes('2026-11', file), 100, 'paid sí suma');
assert.equal(listDonationsMes('2026-11', 10, file).length, 1, 'paid visible sí lista');
const reintento = markDonationPaid({ token: 'don_abc123', sessionId: 'cs_test_1', amount: 100 }, file);
assert.equal(reintento?.id, pagada?.id, 'reintento del evento no duplica');
assert.equal(sumDonationsMes('2026-11', file), 100, 'reintento no suma doble');

// Segunda donación con monto oculto: sale como `nick + donó`, sin cifra.
createDonationIntent({ token: 'don_def456', nick: 'Morrita_9', mes: '2026-11', mensaje: '', visible: true, montoVisible: false }, file);
markDonationPaid({ token: 'don_def456', sessionId: 'cs_test_2', amount: 50 }, file);
assert.equal(sumDonationsMes('2026-11', file), 150, 'oculta suma igual');
const visibles = listDonationsMes('2026-11', 10, file);
assert.equal(visibles.length, 2, 'monto oculto sí lista (sin cifra)');
assert.equal(visibles.find((d) => d.nick === 'Morrita_9')?.monto_visible, 0, 'monto_visible=0');
assert.equal(listDonationIntents('2026-11', file).length, 2, 'admin ve todo');

// Ocultar tras publicar: sale de la lista, el monto sigue.
setDonationVisible(pagada.id, false, file);
assert.equal(listDonationsMes('2026-11', 10, file).length, 1, 'oculta sale de la lista');
assert.equal(sumDonationsMes('2026-11', file), 150, 'oculta sigue sumando');

// Otro mes no mezcla.
assert.equal(sumDonationsMes('2026-12', file), 0, 'mes distinto no suma');

// Registro manual del admin (pago visto en Dashboard sin intento previo).
import { marcarDonacionManual } from '../src/lib/db.ts';
const manual = createDonationIntent({ token: 'don_manual1', nick: 'Padrino', mes: '2026-12', visible: true }, file);
const reg = marcarDonacionManual(manual.id, 75, 'cs_manual_1', file);
assert.equal(reg?.estado, 'paid', 'registro manual marca paid');
assert.equal(reg?.monto_pagado, 75);
assert.equal(sumDonationsMes('2026-12', file), 75, 'manual suma');
// Idempotente por referencia y no re-marca un paid.
assert.equal(marcarDonacionManual(manual.id, 75, 'cs_manual_1', file)?.id, reg?.id, 'misma referencia no duplica');
assert.equal(marcarDonacionManual(manual.id, 75, 'cs_otro', file), undefined, 'paid no transiciona de nuevo');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('donaciones-barra.test.mjs: OK (tabla, intents, idempotencia, suma/lista, ocultos)');
