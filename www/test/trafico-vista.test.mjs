// Test del mapper de la isla de tráfico (cambio www-preact-lazy): del JSON
// de /api/presencia a la vista, sin DOM ni red. El contrato nunca-cero:
// inalcanzable o sin datos pinta "—" / "Sin respuesta", jamás un 0.
// Uso: node test/trafico-vista.test.mjs
import assert from 'node:assert';
import { vistaTrafico } from '../src/lib/trafico-vista.ts';

const textos = {
  nivel: { vacio: 'casi vacío', tranquilo: 'tranquilo', movido: 'movido', lleno: 'lleno' },
  estado: { ok: 'Alguien adentro', vacio: 'Ahora casi vacío', 'sin-respuesta': 'Sin respuesta · pregunta en Discord', 'sin-datos': 'Todavía sin medición de actividad.', stale: 'Datos algo atrasados' },
};

function respuesta(grupos) {
  return { ahora: 1_000, intervaloMs: 60_000, coverageMin: 0.6, textos, flota: { estado: 'sin-datos' }, grupos };
}

function modelo(unidad, extra = {}) {
  return {
    unidad, estado: 'ok', nivel: 'movido', adentro: 4, capacidad: 20, edadMs: 20_000,
    conConteo: true, bandaTexto: 'suele estar movido 19:00–23:00',
    curva: Array.from({ length: 24 }, (_, hora) => ({
      hora, media: hora >= 19 && hora <= 22 ? 5 : 1, pico: 7, coverage: 1, p50: 4, p75: 7,
    })),
    traficoHoyHoras: 2.5, ahora: { dia: 1, hora: 20 }, ...extra,
  };
}

// --- sin modelo → null (el shell se queda) ---------------------------------
{
  const v = vistaTrafico(respuesta([]), 'surv');
  assert.equal(v, null);
}

// --- modelo ok → números, cuenta e insignia --------------------------------
{
  const v = vistaTrafico(respuesta([modelo('surv')]), 'surv');
  assert.ok(v);
  assert.equal(v.estado, 'ok');
  assert.equal(v.adentroTexto, '4');
  assert.equal(v.capacidadTexto, '20');
  assert.equal(v.cuenta, '4/20');
  assert.equal(v.resumenTexto, '4 de 20 adentro');
  assert.equal(v.insigniaTexto, 'En línea · 4/20');
  assert.equal(v.insigniaViva, 'si');
  assert.equal(v.barras.length, 24);
  assert.equal(v.bandas.length, 24);
  assert.ok(v.barras.every((b) => b.cubierto), 'las 24 horas medidas');
  assert.ok(v.bandas.every((b) => b !== null), 'banda típica en las 24 horas');
  assert.equal(v.traficoHoyHoras, 2.5);
}

// --- inalcanzable → "—" y "Sin respuesta", jamás 0 -------------------------
{
  const v = vistaTrafico(
    respuesta([modelo('surv', { estado: 'sin-respuesta', nivel: null, adentro: null, capacidad: 20, conConteo: false, edadMs: 400_000, curva: [] })]),
    'surv',
  );
  assert.ok(v);
  assert.equal(v.estado, 'sin-respuesta');
  assert.equal(v.adentroTexto, '—', 'inalcanzable no es cero');
  assert.ok(!v.resumenTexto.includes('0'), 'ningún cero afirmado');
  assert.equal(v.insigniaTexto, 'Sin respuesta · pregunta en Discord');
  assert.equal(v.insigniaViva, 'no');
  assert.ok(v.barras.every((b) => !b.cubierto && b.height === 0), 'curva vacía sin barras afirmadas');
}

// --- hueco de coverage → barra no afirmada ----------------------------------
{
  const curva = Array.from({ length: 24 }, (_, hora) => ({
    hora, media: hora === 3 ? null : 2, pico: 3, coverage: hora === 3 ? 0.03 : 1, p50: 1, p75: 3,
  }));
  const v = vistaTrafico(respuesta([modelo('surv', { curva })]), 'surv');
  assert.ok(v);
  assert.equal(v.barras[3].cubierto, false);
  assert.equal(v.barras[3].titulo, '03:00 · sin datos');
  assert.equal(v.barras[4].cubierto, true);
  assert.equal(v.barras[4].titulo, '04:00 · 2 adentro');
}

// --- stale → edad con aviso --------------------------------------------------
{
  const v = vistaTrafico(
    respuesta([modelo('surv', { estado: 'stale', edadMs: 6 * 3_600_000 })]),
    'surv',
  );
  assert.ok(v);
  assert.ok(v.edad.includes('puede estar atrasado'), v.edad);
  assert.equal(v.adentroTexto, '4', 'stale con conteo sí afirma');
}

console.log('trafico-vista: 5 bloques correctos');
