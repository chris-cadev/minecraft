// Test de /salud (cambio www-preact-lazy): 200 con JSON mínimo y no-store,
// con la DB ausente (la crea) y con DB existente. Sin render, sin red.
// Uso: node test/salud.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GET } from '../src/pages/salud.ts';
import { closeDb, getDb } from '../src/lib/db.ts';

// --- DB ausente: responde 200 igual ------------------------------------------------
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-salud-ausente-'));
  process.env.DB_PATH = path.join(tmp, 'no-existe-aun.db');
  const res = await GET({});
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.ok(fs.existsSync(process.env.DB_PATH), 'la crea vacía como cualquier request');
  closeDb();
  fs.rmSync(tmp, { recursive: true, force: true });
}

// --- DB existente con datos: 200 sin tocar nada ------------------------------------
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-salud-presente-'));
  const file = path.join(tmp, 'whitelist.db');
  process.env.DB_PATH = file;
  getDb(file).prepare('SELECT 1 AS ok').get();
  const antes = fs.statSync(file).mtimeMs;
  const res = await GET({});
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(fs.statSync(file).mtimeMs, antes, 'solo lectura, sin escrituras');
  closeDb();
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log('salud.test.mjs: OK (200 con DB ausente y presente, no-store, sin render)');
