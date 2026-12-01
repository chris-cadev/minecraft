// Test del resolvedor de parent del embed (puro, sin SSR).
// Uso: node test/stream-parent.test.mjs
import assert from 'node:assert';
import { resolveParent } from '../src/lib/stream.ts';

assert.equal(resolveParent('mc.chrislabs.net', 'localhost'), 'mc.chrislabs.net', 'host configurado gana');
assert.equal(resolveParent('  MC.ChrisLabs.Net  ', 'localhost'), 'mc.chrislabs.net', 'trim + minúsculas');
assert.equal(resolveParent('', 'localhost'), 'localhost', 'vacío → fallback');
assert.equal(resolveParent(undefined, 'localhost'), 'localhost', 'ausente → fallback');
assert.equal(resolveParent('https://mc.chrislabs.net/', 'localhost'), 'localhost', 'URL completa → fallback');
assert.equal(resolveParent('mc.chrislabs.net/directo', 'localhost'), 'localhost', 'con ruta → fallback');
assert.equal(resolveParent('mc_chrislabs.net', 'localhost'), 'localhost', 'guion bajo → fallback');
assert.equal(resolveParent('Mc-01.ChrisLabs.Net', 'origen'), 'mc-01.chrislabs.net', 'subdominio con guion vale');

console.log('ok: resolveParent');
