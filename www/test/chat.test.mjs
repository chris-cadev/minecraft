// Test round-trip chat del directo: save → pending → curate (approved/featured/hidden).
// Uso: node test/chat.test.mjs  (usa DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getDb,
  closeDb,
  saveChatMessage,
  listChatMessages,
  listCuratedFeed,
  curateChatMessage,
} from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-chat-test-'));
const file = path.join(tmp, 'whitelist.db');

getDb(file);

// Vacíos y recortes no se guardan.
assert.equal(saveChatMessage('  ', 'hola', file), undefined, 'remitente vacío no se guarda');
assert.equal(saveChatMessage('ana', '   ', file), undefined, 'texto vacío no se guarda');

const m1 = saveChatMessage('ana', 'qué buen directo', file);
assert.ok(m1 && m1.id > 0, 'debe tener id');
assert.equal(m1.status, 'pending', 'recién guardado debe ser pending');
const m2 = saveChatMessage('beto', 'saludos desde el chat', file);
assert.ok(m2 && m2.id > m1.id, 'ids crecientes');

assert.equal(listChatMessages('pending', 100, file).length, 2, 'dos pendientes');
assert.equal(listCuratedFeed(50, file).length, 0, 'feed vacío sin curados');

// Aprobar uno: sale de pendientes y entra al feed.
const ap = curateChatMessage(m1.id, 'approved', file);
assert.ok(ap, 'aprobar devuelve la fila');
assert.equal(ap.status, 'approved');
assert.equal(listChatMessages('pending', 100, file).length, 1, 'un pendiente menos');
let feed = listCuratedFeed(50, file);
assert.equal(feed.length, 1, 'un curado en el feed');
assert.equal(feed[0].sender, 'ana');

// Destacar el otro y ocultar el primero: el feed solo lleva featured.
curateChatMessage(m2.id, 'featured', file);
curateChatMessage(m1.id, 'hidden', file);
feed = listCuratedFeed(50, file);
assert.equal(feed.length, 1, 'el oculto sale del feed');
assert.equal(feed[0].status, 'featured');
assert.equal(listChatMessages('hidden', 100, file).length, 1, 'un oculto');

// Re-curar al mismo estado no cambia nada; el feed nunca filtra pending/hidden.
assert.equal(curateChatMessage(m2.id, 'featured', file), undefined, 'mismo estado no aplica');
feed = listCuratedFeed(50, file);
assert.ok(feed.every((m) => m.status === 'approved' || m.status === 'featured'), 'feed solo curados');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('chat.test.mjs: OK (save → pending → approved/featured/hidden, feed solo curados)');
