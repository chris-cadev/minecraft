// Test del cliente de Trafico (cambio add-presence-traffic-indicator) con un
// DOM de juguete: sin navegador, sin red. Verifica montajes independientes,
// pausa con la pestaña oculta, tolerancia al fallo y que lo que cambia no viva
// en una región aria-live.
// Uso: node test/presencia-client.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  aplicarMonto,
  barraHora,
  descubrirMontos,
  edadTexto,
  iniciarRefresco,
  modeloPara,
} from '../src/lib/presencia-client.ts';

// El primer tick es asíncrono: se espera un giro de microtasks.
const flush = () => new Promise((r) => setTimeout(r, 0));

// --- DOM de juguete -------------------------------------------------------
class Nodo {
  constructor(tag, attrs = {}, hijos = []) {
    this.tag = tag;
    this.attrs = new Map(Object.entries(attrs));
    this.hijos = hijos;
    this.textContent = '';
  }
  getAttribute(n) {
    return this.attrs.has(n) ? this.attrs.get(n) : null;
  }
  setAttribute(n, v) {
    this.attrs.set(n, String(v));
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] ?? null;
  }
  querySelectorAll(sel) {
    const clave = sel.replace(/[[\]]/g, '');
    const busca = (n) => (n.hijos ?? []).flatMap((h) => (h.getAttribute && h.getAttribute(clave) !== null ? [h] : []).concat(busca(h)));
    return busca(this);
  }
}

function montaje(unidad, extra = {}) {
  const raiz = new Nodo('div', { 'data-trafico': unidad, 'data-alto': 48, 'data-ancho': 288, 'data-escala': 8, ...extra });
  const estado = new Nodo('strong');
  const nivel = new Nodo('span');
  const edad = new Nodo('span');
  const banda = new Nodo('span');
  const ahora = new Nodo('line', { 'data-trafico-ahora': '' });
  const puntos = Array.from({ length: 24 }, (_, h) => new Nodo('rect', { 'data-trafico-punto': '', 'data-hora': String(h).padStart(2, '0') }));
  raiz.hijos = [estado, nivel, edad, banda, ahora, ...puntos];
  return { raiz, unidad, estado, nivel, edad, banda, puntos, ahora };
}

// --- descubrirMontos ------------------------------------------------------
{
  const a = montaje('surv');
  const b = montaje('__flota__');
  const doc = { querySelectorAll: (sel) => (sel === '[data-trafico]' ? [a.raiz, b.raiz] : []) };
  const montos = descubrirMontos(doc);
  assert.equal(montos.length, 2);
  assert.deepEqual(montos.map((m) => m.unidad), ['surv', '__flota__']);
  assert.equal(montos[0].puntos.length, 24);
}

// --- 3.4 dos montajes, un solo bucle, datos propios -----------------------
{
  const m1 = montaje('surv');
  const m2 = montaje('crea');
  let peticiones = 0;
  const respuesta = {
    ahora: 1_000,
    textos: { nivel: { lleno: 'lleno', movido: 'movido' }, estado: { ok: 'Alguien adentro', 'sin-datos': 'Todavía sin medición de actividad.' } },
    flota: { estado: 'ok', nivel: 'lleno', adentro: 7, capacidad: 20, edadMs: 20_000, bandaTexto: 'suele estar lleno 20:00–23:00', ahora: { dia: 1, hora: 20 }, curva: Array.from({ length: 24 }, (_, h) => ({ hora: h, media: h === 20 ? 7 : 0, pico: 7, coverage: 1, p50: 5, p75: 8 })) },
    grupos: [
      { unidad: 'surv', estado: 'ok', nivel: 'lleno', adentro: 5, capacidad: 20, edadMs: 20_000, ahora: { dia: 1, hora: 20 }, curva: [] },
      { unidad: 'crea', estado: 'sin-respuesta', nivel: null, adentro: null, capacidad: null, edadMs: 90_000, ahora: { dia: 1, hora: 20 }, curva: [] },
    ],
  };
  let programado = null;
  const cerrar = iniciarRefresco([m1, m2], {
    fetchFn: async () => {
      peticiones++;
      return { ok: true, json: async () => respuesta };
    },
    intervaloMs: 30_000,
    visible: () => true,
    temporizador: (fn, ms) => {
      programado = { fn, ms };
      return 1;
    },
  });
  await flush();
  assert.equal(peticiones, 1, 'una sola petición para toda la página');
  assert.equal(programado.ms, 30_000);
  assert.equal(m1.raiz.getAttribute('data-estado'), 'ok');
  assert.equal(m2.raiz.getAttribute('data-estado'), 'sin-respuesta');
  assert.match(m1.nivel.textContent, /lleno · 5\/20 adentro/);
  assert.equal(m2.nivel.textContent, '', 'el otro montaje no hereda su nivel');
  assert.match(m1.estado.textContent, /Alguien adentro/);
  assert.match(m2.edad.textContent, /hace 2 min/);
  assert.equal(modeloPara('__flota__', respuesta).adentro, 7);
  assert.equal(modeloPara('nada', respuesta), undefined);
  cerrar();
}

// --- un montaje sin su grupo en la respuesta: sin-datos -------------------
{
  const m = montaje('fantasma');
  aplicarMonto(m, { textos: { nivel: {}, estado: { 'sin-datos': 'Todavía sin medición de actividad.' } }, grupos: [] }, undefined);
  assert.equal(m.raiz.getAttribute('data-estado'), 'sin-datos');
  assert.equal(m.estado.textContent, 'Todavía sin medición de actividad.');
}

// --- pestaña oculta: no pregunta -----------------------------------------
{
  const m = montaje('surv');
  let peticiones = 0;
  let visible = false;
  const cerrar = iniciarRefresco([m], {
    fetchFn: async () => {
      peticiones++;
      return { ok: true, json: async () => ({ grupos: [] }) };
    },
    visible: () => visible,
    temporizador: () => 1,
  });
  await flush();
  assert.equal(peticiones, 0, 'oculta: ni el primer intento');
  visible = true;
  cerrar();
}

// --- fetch que falla: el DOM no se toca ----------------------------------
{
  const m = montaje('surv');
  m.estado.textContent = 'LO QUE HABÍA';
  const cerrar = iniciarRefresco([m], {
    fetchFn: async () => {
      throw new Error('sin red');
    },
    temporizador: () => 1,
  });
  await flush();
  assert.equal(m.estado.textContent, 'LO QUE HABÍA', 'sin red conserva lo pintado');
  assert.equal(m.raiz.getAttribute('data-estado'), null);
  const m2 = montaje('surv');
  const cerrar2 = iniciarRefresco([m2], {
    fetchFn: async () => ({ ok: false, json: async () => ({}) }),
    temporizador: () => 1,
  });
  await flush();
  assert.equal(m2.raiz.getAttribute('data-estado'), null, 'un 500 tampoco pinta nada');
  cerrar();
  cerrar2();
}

// --- barraHora: hueco != cero --------------------------------------------
{
  const hueca = barraHora({ hora: 3, media: null, coverage: 0.1, p50: null, p75: null }, 48, 8);
  assert.equal(hueca.alto, 0);
  assert.equal(hueca.confiable, false);
  assert.equal(hueca.y, 48);
  const adentro = barraHora({ hora: 4, media: 3, coverage: 1, p50: 2, p75: 5 }, 48, 8);
  assert.equal(adentro.alto, 24);
  assert.equal(adentro.y, 24);
  assert.equal(barraHora(undefined, 48, 8).confiable, false);
  const cero = barraHora({ hora: 5, media: 0, coverage: 1, p50: 0, p75: 1 }, 48, 8);
  assert.equal(cero.confiable, true, 'medir cero sí es un dato');
  assert.equal(cero.alto, 2, 'y se dibuja como una línea mínima, no como hueco');
}

// --- edadTexto ------------------------------------------------------------
{
  assert.equal(edadTexto(20_000), 'ahora mismo');
  assert.equal(edadTexto(120_000), 'hace 2 min');
  assert.equal(edadTexto(3 * 3_600_000), 'hace 3 h');
  assert.equal(edadTexto(null), '');
}

// --- 3.5 nada de lo que cambia vive en una región viva -------------------
{
  const archivo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/components/Trafico.astro');
  const fuente = fs.readFileSync(archivo, 'utf8');
  for (const clave of ['data-trafico-estado', 'data-trafico-nivel', 'data-trafico-edad', 'data-trafico-banda']) {
    const linea = fuente.split('\n').find((l) => l.includes(clave)) ?? '';
    assert.ok(!/aria-live|role="status"/.test(linea), `${clave} no debe anunciarse en cada refresco`);
  }
  assert.match(fuente, /role="img"/, 'la curva se describe con una etiqueta estable');
}

console.log('presencia-client.test.mjs: OK (montajes independientes, pausa, fallo, hueco != cero, sin aria-live)');
