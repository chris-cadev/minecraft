// CSRF admin: token firmado por render + verificación de origen.
// Uso: node test/admin-csrf.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import { firmarCsrfAdmin, verificarCsrfAdmin } from '../src/lib/form-protection.ts';

const SECRETO = 'test-secreto-admin';
const USER = 'mod';
const AHORA = 1_800_000_000;

// Token válido pasa atado al usuario; otro usuario/secreto/expirado falla.
const tok = firmarCsrfAdmin(USER, AHORA, SECRETO);
assert.ok(verificarCsrfAdmin(tok, USER, SECRETO, AHORA).ok, 'token vigente pasa');
assert.ok(!verificarCsrfAdmin(tok, 'otro', SECRETO, AHORA).ok, 'otro usuario falla');
assert.ok(!verificarCsrfAdmin(tok, USER, 'otro-secreto', AHORA).ok, 'otro secreto falla');
assert.ok(!verificarCsrfAdmin(tok, USER, SECRETO, AHORA + 12 * 3600 + 1).ok, 'expirado falla');
assert.ok(!verificarCsrfAdmin('', USER, SECRETO, AHORA).ok, 'ausente falla');
assert.ok(!verificarCsrfAdmin('sin-punto', USER, SECRETO, AHORA).ok, 'malformado falla');

// Middleware: origen para /api/* + token para POST /api/admin/* con 403.
const mw = fs.readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
assert.ok(mw.includes("startsWith('/api/')"), 'chequea origen en /api/*');
assert.ok(mw.includes('127.0.0.1'), 'permite túnel local');
assert.ok(mw.includes("startsWith('/api/admin/')"), 'exige token en admin');
assert.ok(mw.includes('__csrf') || mw.includes('NOMBRE_CSRF'), 'lee el token');
assert.ok(mw.includes('403'), 'bloquea con 403');

// Componente emite el hidden firmado.
const comp = fs.readFileSync(new URL('../src/components/AdminCsrf.astro', import.meta.url), 'utf8');
assert.ok(comp.includes('firmarCsrfAdmin'), 'firma por render');
assert.ok(comp.includes('__csrf') || comp.includes('NOMBRE_CSRF'), 'emite hidden');

// Todos los forms admin llevan el token.
for (const pagina of ['../src/pages/admin/index.astro', '../src/pages/admin/chat.astro']) {
  const src = fs.readFileSync(new URL(pagina, import.meta.url), 'utf8');
  const forms = (src.match(/<form method="post" action="\/api\/admin\//g) || []).length;
  const tokens = (src.match(/<AdminCsrf \/>/g) || []).length;
  assert.ok(forms > 0, `${pagina} tiene forms admin`);
  assert.equal(tokens, forms, `${pagina}: cada form lleva su token (${tokens}/${forms})`);
}

console.log('admin-csrf.test.mjs: OK (token firmado, origen, todos los forms)');
