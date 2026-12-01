// Test del endpoint de presencia (cambio add-presence-traffic-indicator).
// Uso: node test/presencia-api.test.mjs   (DB temporal, sin red)
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GET } from '../src/pages/api/presencia.ts';
import { closeDb, getDb, registrarMuestraPresencia } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-presencia-api-test-'));
process.env.DB_PATH = path.join(tmp, 'whitelist.db');
process.env.PRESENCIA_TZ = 'America/Tijuana';

const llama = async (url = 'http://local.test/api/presencia') => {
  const res = await GET({ url: new URL(url), request: new Request(url) });
  const texto = await res.text();
  return { res, texto, json: JSON.parse(texto) };
};

// Sin nada configurado: 200 con estado explícito, jamás un 500.
delete process.env.SERVERS_JSON;
{
  const { res, json } = await llama();
  assert.equal(res.status, 200);
  assert.equal(json.flota.estado, 'sin-config');
  assert.deepEqual(json.grupos, []);
  assert.match(res.headers.get('cache-control'), /^public, max-age=\d+$/);
}

// Configurado pero sin muestras: 'sin-datos' explícito (no un cero).
process.env.SERVERS_JSON = JSON.stringify([
  { name: 'Supervivencia Java', host: 'j.example', port: 25565, backend: 'surv' },
  { name: 'Supervivencia Bedrock', host: 'j.example', port: 19132, edition: 'bedrock', backend: 'surv' },
]);
{
  const { json } = await llama();
  assert.equal(json.flota.estado, 'sin-datos');
  assert.equal(json.grupos.length, 1, 'un grupo por backend, no por tarjeta');
  assert.equal(json.grupos[0].unidad, 'surv');
}

// Con muestra: el modelo sale completo y sin identidades.
{
  const ts = Math.floor(Date.now() / 60_000) * 60_000;
  registrarMuestraPresencia({ unidad: 'surv', ts, online: 4, max: 20, reachable: true });
  registrarMuestraPresencia({ unidad: '__flota__', ts, online: 4, max: 20, reachable: true });
  const { texto, json } = await llama();
  assert.equal(json.flota.estado, 'ok');
  assert.equal(json.flota.adentro, 4);
  assert.equal(json.flota.capacidad, 20);
  assert.ok(json.flota.nivel, 'nivel derivado de los umbrales');
  assert.ok(Array.isArray(json.flota.curva));
  assert.ok(json.textos.nivel.lleno, 'las etiquetas viajan con el modelo');
  // Privacidad: la respuesta no puede nombrar a nadie.
  assert.ok(!/"nick|contacto|player|uuid|sender/i.test(texto), 'sin identidades en el JSON');
  const uno = await llama('http://local.test/api/presencia?unidad=surv');
  assert.equal(uno.json.grupos[0].unidad, 'surv');
}

// Las tablas de presencia no pueden tener columnas que nombren a alguien.
{
  const columnas = ['presencia_samples', 'presencia_horas', 'presencia_tipica'].flatMap((t) =>
    getDb()
      .prepare(`PRAGMA table_info(${t})`)
      .all()
      .map((c) => `${t}.${c.name}`),
  );
  assert.ok(columnas.length > 0);
  assert.ok(
    !columnas.some((c) => /nick|player|jugador|uuid|nombre|sender|token|ip\b/i.test(c)),
    `columnas con identidad: ${columnas.filter((c) => /nick|player|uuid|nombre|sender/i.test(c)).join(', ')}`,
  );
}

closeDb();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('presencia-api.test.mjs: OK (200 con estados, un grupo por backend, sin identidades)');
