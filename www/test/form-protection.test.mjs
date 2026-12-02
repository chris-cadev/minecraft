// Protección de forms: firma HMAC 2h, llave UUID única, honeypot.
// Uso: node test/form-protection.test.mjs
import assert from 'node:assert';
import { firmarFormulario, verificarFirmaFormulario, nuevaLlaveForm, esLlaveFormValida, hayTrampa } from '../src/lib/form-protection.ts';

const SECRETO = 'test-secreto';
const AHORA = 1_800_000_000;

// Firma válida pasa, manipulada/expirada falla.
const firma = firmarFormulario(AHORA, SECRETO);
assert.ok(verificarFirmaFormulario(firma, SECRETO, AHORA).ok, 'firma vigente pasa');
assert.ok(!verificarFirmaFormulario(firma, SECRETO, AHORA + 2 * 3600 + 1).ok, 'expirada falla');
assert.ok(!verificarFirmaFormulario(firma, 'otro-secreto', AHORA).ok, 'secreto distinto falla');
assert.ok(!verificarFirmaFormulario(firma.slice(0, -1) + (firma.endsWith('0') ? '1' : '0'), SECRETO, AHORA).ok, 'manipulada falla');
assert.ok(!verificarFirmaFormulario('', SECRETO, AHORA).ok, 'ausente falla');
assert.ok(!verificarFirmaFormulario('sin-punto', SECRETO, AHORA).ok, 'malformada falla');
// Sin secreto configurado = modo compatible (no exigible).
assert.ok(verificarFirmaFormulario('', '', AHORA).ok, 'sin secreto no bloquea');

// Llave única con formato UUID.
const vistos = new Set();
for (let i = 0; i < 50; i++) {
  const l = nuevaLlaveForm();
  assert.ok(esLlaveFormValida(l), 'llave con formato UUID');
  assert.ok(!vistos.has(l), 'llave única');
  vistos.add(l);
}
assert.ok(!esLlaveFormValida(''), 'vacía no vale');
assert.ok(!esLlaveFormValida('don_abc'), 'otro formato no vale');

// Honeypot.
assert.ok(!hayTrampa(''), 'vacía no es trampa');
assert.ok(!hayTrampa('   '), 'espacios no son trampa');
assert.ok(hayTrampa('http://spam'), 'contenido es bot');

console.log('form-protection.test.mjs: OK (firma 2h, llave única, honeypot)');
