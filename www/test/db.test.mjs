// Test round-trip SQLite: insert → pending → approve (+ reject).
// Uso: node test/db.test.mjs  (usa DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getDb, closeDb, createRequest, listRequests, decideRequest } from '../src/lib/db.ts';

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

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('db.test.mjs: OK (insert → pending → approve/reject)');
