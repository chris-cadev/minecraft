// Dialog de donación: separación whitelist/donar, fallback /donar e idempotencia.
// Uso: node test/donar-dialog.test.mjs  (DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { esLlaveDonacionValida, nuevoTokenDonacion, crearIntentoDonacion } from '../src/lib/donaciones.ts';
import { closeDb, getDb } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-donardialog-test-'));
const file = path.join(tmp, 'donar-dialog.db');
getDb(file);

// 1. Llave válida = token don_ + 18 hex; otra cosa no vale.
assert.ok(esLlaveDonacionValida(nuevoTokenDonacion()), 'llave recién generada vale');
assert.ok(!esLlaveDonacionValida(''), 'vacía no vale');
assert.ok(!esLlaveDonacionValida('don_corta'), 'corta no vale');
assert.ok(!esLlaveDonacionValida('don_ZZZZZZZZZZZZZZZZZZ'), 'no-hex no vale');
assert.ok(!esLlaveDonacionValida(undefined), 'undefined no vale');

// 2. Doble POST misma llave = una sola fila, mismo token (anti doble-clic).
const llave = nuevoTokenDonacion();
const a = crearIntentoDonacion({ nick: 'Alo.alo', mes: '2026-12', llave }, file);
const b = crearIntentoDonacion({ nick: 'Alo.alo', mes: '2026-12', llave }, file);
assert.equal(a.id, b.id, 'misma llave no duplica fila');
assert.equal(a.token, llave, 'se reusa la llave como token');
assert.equal(b.token, llave, 'reintento devuelve el mismo token');
const total = getDb(file).prepare('SELECT count(*) AS c FROM donations WHERE token = ?').get(llave).c;
assert.equal(total, 1, 'un solo intent en DB');

// 3. Sin llave (clientes viejos) sigue creando como hoy.
const c = crearIntentoDonacion({ nick: 'Viejo', mes: '2026-12' }, file);
assert.match(c.token, /^don_[0-9a-f]{18}$/, 'sin llave genera token');

// 4. Donar.astro: sección sin inputs fuera del dialog, botón fallback a /donar.
const donarSrc = fs.readFileSync(new URL('../src/components/Donar.astro', import.meta.url), 'utf8');
assert.ok(donarSrc.includes('data-donar-dialog'), 'existe dialog');
assert.ok(donarSrc.includes('href="/donar"'), 'botón con fallback a /donar');
assert.ok(donarSrc.includes('name="__llave"'), 'form lleva __llave');
assert.ok(donarSrc.includes('aria-haspopup="dialog"'), 'botón anuncia dialog');
assert.ok(!/<section[^>]*id="donar"[\s\S]*<input[^>]*name="nick"[\s\S]*<\/section>/.test(
  donarSrc.replace(/<dialog[\s\S]*?<\/dialog>/, ''),
), 'fuera del dialog no hay input nick');
assert.ok(donarSrc.includes('showModal'), 'abre con showModal y feature-detect');

// 5. Ruta /donar existe, con estilos, mismo endpoint y __llave.
const donarPage = fs.readFileSync(new URL('../src/pages/donar.astro', import.meta.url), 'utf8');
assert.ok(donarPage.includes('action="/api/donaciones/intento"'), '/donar POSTea al mismo endpoint');
assert.ok(donarPage.includes('name="__llave"'), '/donar lleva __llave');
assert.ok(donarPage.includes('role="alert"'), '/donar anuncia errores');

// 6. Endpoint: inválido hace PRG a /donar (con estilos), válido idempotente ya probado arriba.
const intentoSrc = fs.readFileSync(new URL('../src/pages/api/donaciones/intento.ts', import.meta.url), 'utf8');
assert.ok(intentoSrc.includes('/donar?'), 'error redirige a /donar con query');
assert.ok(intentoSrc.includes('__llave'), 'endpoint lee __llave');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('donar-dialog.test.mjs: OK (dialog, fallback /donar, idempotencia por llave)');
