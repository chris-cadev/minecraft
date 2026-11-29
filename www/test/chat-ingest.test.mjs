// Test ingesta del chat sin red: socket falso que habla IRC mínimo.
// Uso: node test/chat-ingest.test.mjs  (usa DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  parseIrcLinea,
  startChatIngest,
  ensureChatIngest,
} from '../src/lib/twitch-chat.ts';
import { listChatMessages, closeDb } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-chatingest-test-'));
process.env.DB_PATH = path.join(tmp, 'whitelist.db');

// Parser puro.
assert.deepEqual(parseIrcLinea('PING :tmi.twitch.tv'), { tipo: 'ping' });
assert.deepEqual(parseIrcLinea(':ana!ana@ana.tmi.twitch.tv PRIVMSG #canalprueba :qué buen directo'), {
  tipo: 'mensaje',
  sender: 'ana',
  text: 'qué buen directo',
});
assert.deepEqual(parseIrcLinea(':tmi.twitch.tv 001 justinfan1 :hola'), { tipo: 'otro' });
assert.deepEqual(parseIrcLinea('basura'), { tipo: 'otro' });

class SocketFalso {
  constructor(creados) {
    this.enviado = [];
    this.handlers = {};
    this.creados = creados;
    creados.push(this);
  }
  addEventListener(tipo, fn) {
    (this.handlers[tipo] ??= []).push(fn);
  }
  send(datos) {
    this.enviado.push(datos);
  }
  close() {}
  emitir(tipo, ev) {
    for (const fn of this.handlers[tipo] ?? []) fn(ev);
  }
}

const creados = [];
const ingesta = startChatIngest({
  canal: 'canalprueba',
  crearSocket: () => new SocketFalso(creados),
  reintentosMs: [10],
});
assert.equal(creados.length, 1, 'abre una conexión');

const s0 = creados[0];
s0.emitir('open', {});
assert.ok(s0.enviado.some((l) => l.startsWith('NICK justinfan')), 'envía NICK anónimo');
assert.ok(s0.enviado.includes('JOIN #canalprueba'), 'hace JOIN al canal');

// Un mensaje del chat falso llega a SQLite como pendiente en el acto.
s0.emitir('message', {
  data: ':beto!beto@beto.tmi.twitch.tv PRIVMSG #canalprueba :saludos desde el chat\r\n',
});
let pendientes = listChatMessages('pending', 100);
assert.equal(pendientes.length, 1, 'mensaje guardado como pending');
assert.equal(pendientes[0].sender, 'beto');
assert.equal(pendientes[0].text, 'saludos desde el chat');

// PING → PONG; líneas raras se ignoran sin guardar.
s0.emitir('message', { data: 'PING :tmi.twitch.tv\r\n' });
assert.ok(s0.enviado.some((l) => l.startsWith('PONG')), 'responde PONG');
s0.emitir('message', { data: 'basura sin formato\r\n:servidor 001 x :hola\r\n' });
assert.equal(listChatMessages('pending', 100).length, 1, 'basura ignorada');

// Caída → reconecta con backoff (10 ms en el test).
s0.emitir('close', {});
await new Promise((r) => setTimeout(r, 60));
assert.equal(creados.length, 2, 'reconecta tras el cierre');

// Cerrar frena las reconexiones.
const n = creados.length;
ingesta.cerrar();
creados[creados.length - 1].emitir('close', {});
await new Promise((r) => setTimeout(r, 60));
assert.equal(creados.length, n, 'cerrado ya no reconecta');

// Sin canal no se abre ninguna conexión.
delete process.env.TWITCH_CHANNEL;
assert.equal(ensureChatIngest(), false, 'sin canal no ingiere');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('chat-ingest.test.mjs: OK (IRC falso → SQLite pending, PONG, backoff, sin canal)');
