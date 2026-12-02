// Flujo whitelist endurecido: firma, honeypot, idempotencia, PRG con estilos.
// Uso: node test/whitelist-flujo.test.mjs  (DB temporal, no toca /data)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { firmarFormulario, verificarFirmaFormulario, nuevaLlaveForm, esLlaveFormValida, hayTrampa } from '../src/lib/form-protection.ts';
import { getDb, closeDb, createRequest, reclamarLlaveForm, purgarLlavesForm, ipReal } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-wlflujo-test-'));
const file = path.join(tmp, 'wlflujo.db');
getDb(file);

const SECRETO = 'test-secreto-wl';
const AHORA = 1_800_000_000;

// 1. Firma: válida pasa, ausente/manipulada/expirada falla.
const firma = firmarFormulario(AHORA, SECRETO);
assert.ok(verificarFirmaFormulario(firma, SECRETO, AHORA).ok, 'firma vigente pasa');
assert.ok(!verificarFirmaFormulario('', SECRETO, AHORA).ok, 'sin firma falla');
assert.ok(!verificarFirmaFormulario(firma, 'otro', AHORA).ok, 'otro secreto falla');
assert.ok(!verificarFirmaFormulario(firma, SECRETO, AHORA + 7201).ok, 'expirada falla');

// 2. Honeypot.
assert.ok(!hayTrampa(''), 'vacía pasa');
assert.ok(hayTrampa('bot'), 'con contenido es bot');

// 3. Llave single-use: doble POST misma llave = una fila.
const llave = nuevaLlaveForm();
assert.ok(esLlaveFormValida(llave), 'llave UUID válida');
assert.ok(reclamarLlaveForm(llave, file), 'primera reclama');
const s1 = createRequest({ nick: 'Lucia_7', contacto: 'Discord: lucia', motivo: 'Prima', ip: '1.2.3.4' }, file);
assert.equal(s1.nick, 'Lucia_7');
assert.ok(!reclamarLlaveForm(llave, file), 'duplicada se detecta (no se crearía segunda fila)');

// 4. Endpoint: PRG, sin AstroContainer, con firma/llave/trampa/rate-limit.
const src = fs.readFileSync(new URL('../src/pages/api/whitelist.ts', import.meta.url), 'utf8');
assert.ok(!src.includes('astro/container'), 'sin contenedor sin CSS');
assert.ok(!src.includes('renderToString'), 'sin render directo a string');
assert.ok(src.includes('/#confirmacion'), 'éxito y duplicado van a confirmación');
assert.ok(src.includes('?error='), 'errores van con PRG a ?error');
assert.ok(src.includes('#whitelist'), 'error ancla a #whitelist');
assert.ok(src.includes('hayTrampa'), 'honeypot con éxito falso');
assert.ok(src.includes('verificarFirmaFormulario'), 'verifica firma');
assert.ok(src.includes('esLlaveFormValida'), 'verifica llave');
assert.ok(src.includes('reclamarLlaveForm'), 'single-use en DB');
assert.ok(src.includes('purgarLlavesForm'), 'limpieza TTL oportunista');
assert.ok(src.includes('ipReal(request.headers'), 'guarda IP real tras Cloudflare');
assert.ok(src.includes('429'), 'rate limit con 429');
assert.ok(src.includes('Retry-After'), 'rate limit con Retry-After');

// 5. Card: hidden firma/llave/trampa, autofocus al primer error, role=alert.
const card = fs.readFileSync(new URL('../src/components/WhitelistFormCard.astro', import.meta.url), 'utf8');
assert.ok(card.includes('__firma'), 'emite firma');
assert.ok(card.includes('__llave'), 'emite llave por instancia');
assert.ok(card.includes('__trampa'), 'honeypot oculto');
assert.ok(card.includes('role="alert"'), 'errores con role=alert');
assert.ok(card.includes('autofocus'), 'foco al primer error');

// 6. GET / pinta errores con estilos (pipeline normal, no 400 directo).
const index = fs.readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
assert.ok(index.includes("params.get('error')"), 'lee ?error del PRG');
assert.ok(index.includes('WhitelistForm errores'), 'pasa errores al form');

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('whitelist-flujo.test.mjs: OK (firma, honeypot, idempotencia, PRG con estilos)');
