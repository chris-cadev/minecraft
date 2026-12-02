// Test round-trip SQLite: insert → pending → approve (+ reject).
// Uso: node test/db.test.mjs  (usa DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getDb, closeDb, createRequest, listRequests, decideRequest, reclamarLlaveForm, purgarLlavesForm, ipReal } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-db-test-'));
const file = path.join(tmp, 'whitelist.db');

getDb(file);
const s = createRequest({ nick: 'Lucia_7', contacto: 'Discord: lucia_7', motivo: 'Prima de Ana', ip: '84.121.1.2' }, file);
assert.equal(s.status, 'pending', 'recién creada debe ser pending');
assert.equal(s.nick, 'Lucia_7');
assert.ok(s.id > 0, 'debe tener id');

let pendientes = listRequests('pending', file);
assert.equal(pendientes.length, 1, 'un pendiente listado');
assert.equal(pendientes[0].ip, '84.121.1.2', 'IP persistida');

const ok = decideRequest(s.id, 'approved', 'Verificada en Discord', file);
assert.ok(ok, 'approve devuelve la fila');
assert.equal(ok.status, 'approved');
assert.equal(ok.note, 'Verificada en Discord');

pendientes = listRequests('pending', file);
assert.equal(pendientes.length, 0, 'ya no hay pendientes');
assert.equal(listRequests('approved', file).length, 1, 'una aprobada');

const s2 = createRequest({ nick: 'xX_desconocido', contacto: 'sin contacto' }, file);
const no = decideRequest(s2.id, 'rejected', 'No reconocido', file);
assert.equal(no?.status, 'rejected');
assert.equal(listRequests('rejected', file).length, 1, 'un rechazado');
assert.equal(listRequests('pending', file).length, 0, 'cero pendientes');

// Decidir dos veces no cambia nada (solo pending transiciona).
const doble = decideRequest(s2.id, 'approved', 'intento', file);
assert.equal(doble, undefined, 'segunda decisión no aplica');

// Llaves de idempotencia: primera reclama, segunda detecta duplicada.
assert.equal(reclamarLlaveForm('wl_test_1', file), true, 'primera llave se reclama');
assert.equal(reclamarLlaveForm('wl_test_1', file), false, 'misma llave es duplicada');
assert.equal(reclamarLlaveForm('wl_test_2', file), true, 'otra llave pasa');
// TTL: llave vieja se purga.
getDb(file).prepare(`UPDATE form_keys SET creada_en = datetime('now', '-49 hours') WHERE llave = ?`).run('wl_test_2');
assert.equal(purgarLlavesForm(file), 1, 'purga la vieja');
assert.equal(reclamarLlaveForm('wl_test_2', file), true, 'tras purga se puede reusar');

// IP real: CF-Connecting-IP manda, luego XFF, luego directa.
assert.equal(ipReal(new Headers({ 'CF-Connecting-IP': '1.2.3.4', 'X-Forwarded-For': '5.6.7.8' }), '9.9.9.9'), '1.2.3.4');
assert.equal(ipReal(new Headers({ 'X-Forwarded-For': '5.6.7.8, 9.9.9.9' }), null), '5.6.7.8');
assert.equal(ipReal(new Headers(), '9.9.9.9'), '9.9.9.9');
assert.equal(ipReal(new Headers(), null), null);

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('db.test.mjs: OK (insert → pending → approve/reject)');
