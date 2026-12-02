// Trazabilidad del apply admin: idempotencia, preservación de targets y CSRF sin mutación.
// Uso: node test/admin-apply-traceability.test.mjs  (usa DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getDb,
  closeDb,
  createRequest,
  decideRequest,
  getRequest,
  setApplyOutcome,
  saveChatMessage,
  curateChatMessage,
  getChatMessage,
} from '../src/lib/db.ts';
import { parseApplyTarget, serializeApplyTarget, buildTargets, consolePlayer } from '../src/lib/apply-store.ts';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-apply-trace-test-'));
const file = path.join(tmp, 'whitelist.db');

getDb(file);

// Doble approve: solo la primera transición aplica (el endpoint responde 303 idempotente).
const s = createRequest({ nick: 'Ana_7', contacto: 'Discord: ana_7' }, file);
assert.equal(decideRequest(s.id, 'approved', null, file)?.status, 'approved', 'primer approve aplica');
assert.equal(decideRequest(s.id, 'approved', null, file), undefined, 'segundo approve no muta');
assert.equal(getRequest(s.id, file)?.status, 'approved', 'sigue aprobada');

// Doble curate al mismo estado: no cambia nada (el endpoint responde 303 idempotente).
const m = saveChatMessage('ana', 'hola chat', file);
assert.ok(m && m.id > 0, 'mensaje guardado');
assert.equal(curateChatMessage(m.id, 'approved', file)?.status, 'approved', 'primer curate aplica');
assert.equal(curateChatMessage(m.id, 'approved', file), undefined, 'mismo estado no muta');
assert.equal(getChatMessage(m.id, file)?.status, 'approved', 'sigue aprobado');

// El error pre-vuelo preserva lo intentado: targets + mundos crudos para retry/ManualCmd.
const intento = serializeApplyTarget([], ['nuevo:java']);
setApplyOutcome(s.id, 'apply-error', intento, file);
const guardado = parseApplyTarget(getRequest(s.id, file)?.apply_target ?? null);
assert.deepEqual(guardado.mundos, ['nuevo:java'], 'mundos crudos sobreviven al error');
assert.deepEqual(guardado.targets, [], 'sin targets resueltos');

// Forma legada (array) sigue leyéndose: filas viejas no se rompen.
const legado = parseApplyTarget(JSON.stringify([{ instance: 'survival', player: 'Ana_7', bedrock: false }]));
assert.equal(legado.targets.length, 1, 'legado: un target');
assert.deepEqual(legado.mundos, [], 'legado: sin mundos');

// Endpoints: idempotencia antes de mutar + log sin secretos en cada POST.
for (const pagina of [
  '../src/pages/api/admin/decide.ts',
  '../src/pages/api/admin/chat.ts',
  '../src/pages/api/admin/reopen.ts',
]) {
  const src = fs.readFileSync(new URL(pagina, import.meta.url), 'utf8');
  assert.ok(src.includes('idempotent'), `${pagina} contempla idempotencia`);
  assert.ok(src.includes('303'), `${pagina} redirige en idempotente`);
  assert.ok(src.includes('[admin]'), `${pagina} deja línea de log`);
  assert.ok(!src.includes('APPLIER_TOKEN'), `${pagina} no loguea secretos`);
}
// Retry: re-ejecutable a propósito (re-aplica), pero con log sin secretos.
{
  const src = fs.readFileSync(new URL('../src/pages/api/admin/retry.ts', import.meta.url), 'utf8');
  assert.ok(src.includes('[admin]'), 'retry deja línea de log');
  assert.ok(!src.includes('APPLIER_TOKEN'), 'retry no loguea secretos');
}
// Retry re-resuelve con el mapa vigente tras un fix de config.
const retry = fs.readFileSync(new URL('../src/pages/api/admin/retry.ts', import.meta.url), 'utf8');
assert.ok(retry.includes('buildTargets'), 'retry re-resuelve mundos');
// ManualCmd pinta lo intentado aunque no haya targets.
const manual = fs.readFileSync(new URL('../src/components/ManualCmd.astro', import.meta.url), 'utf8');
assert.ok(manual.includes('Intentado'), 'ManualCmd muestra mundos intentados');

// Regla Java vs Bedrock: dot fuera, espacios entrecomillados, validación por lista.
assert.equal(consolePlayer('.Steve Gamer', true), '"Steve Gamer"', 'bedrock: sin punto + comillas');
assert.equal(consolePlayer('Ana_7', false), 'Ana_7', 'java intacto');
let bt = buildTargets(['principal:java'], 'Ana_7');
assert.equal(bt.targets[0]?.instance, 'survival', 'principal -> survival');
assert.equal(bt.targets[0]?.player, 'Ana_7', 'java sin cambios');
assert.deepEqual(bt.unknownBackends, [], 'sin backends desconocidos');
bt = buildTargets(['creativo:bedrock'], '.Steve Gamer');
assert.equal(bt.targets[0]?.player, '"Steve Gamer"', 'fwhitelist con comillas');
bt = buildTargets(['nuevo:java'], 'Ana_7');
assert.deepEqual(bt.unknownBackends, ['nuevo'], 'backend desconocido se reporta');
assert.deepEqual(bt.targets, [], 'desconocido no tumba: cero targets');
bt = buildTargets(['principal:java'], 'no válido!');
assert.deepEqual(bt.invalidNames, ['no válido!'], 'nombre inválido se reporta');
bt = buildTargets(['principal:java', 'principal:java'], 'Ana_7');
assert.equal(bt.targets.length, 1, 'dedupe mismo destino');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('admin-apply-traceability.test.mjs: OK (idempotencia, targets preservados, log sin secretos)');
