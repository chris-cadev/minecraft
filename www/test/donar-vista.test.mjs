// Test del mapper de la isla de donar (cambio www-preact-lazy): del JSON de
// /api/donaciones/resumen a la vista, sin DOM ni red.
// Uso: node test/donar-vista.test.mjs
import assert from 'node:assert';
import { mesBonito, vistaDonar } from '../src/lib/donar-vista.ts';

// --- oculto → null (la sección no se monta) ---------------------------------
{
  assert.equal(vistaDonar({ visible: false, meta: 200, mes: '2026-11', recaudado: 0, estado: 'vacio', donadores: [] }), null);
}

// --- vacío → invita a ser el primero -----------------------------------------
{
  const v = vistaDonar({ visible: true, meta: 200, mes: '2026-11', recaudado: 0, estado: 'vacio', donadores: [] });
  assert.ok(v);
  assert.equal(v.porcentaje, 0);
  assert.ok(v.estadoTexto.includes('sé el primero'), v.estadoTexto);
  assert.equal(v.donadores.length, 0);
  assert.equal(v.mesBonito, 'noviembre de 2026');
}

// --- parcial → porcentaje y faltantes ---------------------------------------
{
  const v = vistaDonar({
    visible: true, meta: 200, mes: '2026-11', recaudado: 150, estado: 'parcial',
    donadores: [
      { nick: 'Compa A', monto: 100, mensaje: 'Arre', fecha: '2026-11-03' },
      { nick: 'Compa B', monto: null, mensaje: '', fecha: '2026-11-04' },
    ],
  });
  assert.ok(v);
  assert.equal(v.porcentaje, 75);
  assert.ok(v.estadoTexto.includes('$150 de $200 (75%)'), v.estadoTexto);
  assert.equal(v.donadores[0].titulo, 'Compa A donó $100');
  assert.equal(v.donadores[0].cara, 'https://minotar.net/helm/Compa%20A/64.png');
  assert.equal(v.donadores[1].monto, null, 'monto oculto viaja como null');
  assert.equal(v.donadores[1].titulo, 'Compa B donó');
}

// --- cubierta → tope al 100% -------------------------------------------------
{
  const v = vistaDonar({ visible: true, meta: 200, mes: '2026-11', recaudado: 250, estado: 'cubierto', donadores: [] });
  assert.ok(v);
  assert.equal(v.porcentaje, 100, 'tope en 100 aunque sobre');
  assert.ok(v.estadoTexto.includes('Meta cubierta'), v.estadoTexto);
}

// --- mes raro no rompe --------------------------------------------------------
{
  assert.equal(mesBonito('no-es-mes'), 'no-es-mes');
}

console.log('donar-vista.test.mjs: OK (oculto, vacío, parcial, cubierto, mes raro)');
