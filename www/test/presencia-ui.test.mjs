/**
 * Prueba de UI del widget de tráfico (cambio www-preact-lazy).
 * Siembra una DB temporal y levanta el sitio con ella: verifica que el SSR
 * trae shells accesibles sin afirmar conteos, que la isla hidrata al entrar
 * al viewport (scroll) y lo que ve un visitante sin JS (shells + guía).
 *
 * Uso:  node test/presencia-ui.test.mjs
 * Solo local: en modo prod (E2E_BASE_URL remoto) se salta, porque escribir
 * muestras ajenas al target no es lectura.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { abrir, cerrar, sleep, URL_PAGINA } from './fixtures.mjs';
import { closeDb, getDb, guardarHoraPresencia, guardarPuntoTipico, registrarMuestraPresencia } from '../src/lib/db.ts';
import { FLOTA, claveHora, configPresencia, diaHora } from '../src/lib/presencia.ts';

const conf = configPresencia();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-presencia-ui-'));
const db = path.join(tmp, 'whitelist.db');

// DB + entorno ANTES de arrancar el preview (hereda el entorno del proceso).
process.env.DB_PATH = db;
process.env.PRESENCIA_TZ = 'America/Tijuana';
process.env.PRESENCIA_WRITER = ''; // el bucle no corre en las pruebas: datos sembrados
process.env.SERVERS_JSON = JSON.stringify([
  { name: 'Supervivencia Java', host: 'j-surv.example', port: 25565, backend: 'surv' },
  { name: 'Supervivencia Bedrock', host: 'b-surv.example', port: 19132, edition: 'bedrock', backend: 'surv' },
  { name: 'Creativo Java', host: 'j-crea.example', port: 25565, backend: 'crea' },
]);

const ts = Math.floor(Date.now() / conf.intervaloMs) * conf.intervaloMs;
registrarMuestraPresencia({ unidad: 'surv', ts, online: 4, max: 20, reachable: true });
registrarMuestraPresencia({ unidad: FLOTA, ts, online: 4, max: 20, reachable: true });
// 'crea' se queda sin muestras: el otro camino (nunca sondeado) en la misma página.

for (let h = 0; h < 24; h++) {
  // Horas de HOY en la zona del grupo, no las del host que corre la prueba.
  const ahoraLocal = diaHora(ts, conf.zona);
  const muestra = ts - ((ahoraLocal.hora - h + 24) % 24) * 3_600_000;
  const clave = claveHora(muestra, conf.zona);
  const confiable = h !== 3; // una hora con hueco, a propósito
  for (const unidad of ['surv', FLOTA]) {
    guardarHoraPresencia({
      unidad,
      hora: clave,
      media: confiable ? (h >= 19 && h <= 22 ? 5 : 1) : null,
      pico: confiable ? 7 : null,
      traficoMinutos: confiable ? 60 : 0,
      muestras: confiable ? 60 : 2,
      alcanzables: confiable ? 60 : 2,
      coverage: confiable ? 1 : 0.03,
    });
    guardarPuntoTipico({
      unidad,
      dia: ahoraLocal.dia,
      hora: h,
      p50: h >= 19 && h <= 22 ? 4 : 0,
      p75: h >= 19 && h <= 22 ? 7 : 2,
      coverage: confiable ? 1 : 0,
      fuente: 'declared',
      dias: 0,
    });
  }
}
closeDb();

let ent = null;
try {
  ent = await abrir('presencia');
  if (ent.esProd) {
    console.log('SKIPPED: modo prod (esta suite siembra su propia DB).');
  } else {
    const { ev, ok, resumen, fallos } = ent;

    // --- sin JavaScript: el HTML del servidor trae shells, no datos -------
    const html = await fetch(URL_PAGINA).then((r) => r.text());
    ok('la portada responde 200', html.includes('<!DOCTYPE html>'));
    ok('el shell viene renderizado en el servidor', html.includes('data-trafico='));
    ok('una monta por grupo', (html.match(/data-trafico="/g) ?? []).length === 2, String((html.match(/data-trafico="/g) ?? []).length));
    ok('islas diferidas a hacerse visibles', html.includes('client="visible"'));
    ok('el SSR no afirma conteos', !/En línea · 4\/20/.test(html));
    ok('sin cabezas ni imágenes de jugadores', !/<img[^>]+data-trafico/i.test(html) && !/crafatar|mc-heads|minetar|ashcon/i.test(html));
    ok('ambos grupos arrancan en shell sin-datos', /data-trafico="surv"[^>]*data-estado="sin-datos"/.test(html) && /data-trafico="crea"[^>]*data-estado="sin-datos"/.test(html));
    ok('shell accesible en espera', html.includes('aria-busy="true"') && /Cargando actividad/.test(html));

    // --- caché de edge: anónimo sí, con query jamás -------------------------
    const cabAnonima = await fetch(URL_PAGINA).then((r) => r.headers.get('cache-control'));
    ok('el landing anónimo es cacheable en edge', /public, s-maxage=60/.test(cabAnonima ?? ''), cabAnonima ?? '');
    const cabError = await fetch(new URL('/?error=nombre&nombre=X', URL_PAGINA)).then((r) => r.headers.get('cache-control'));
    ok('el landing con query no se cachea', cabError === 'private, no-store', cabError ?? '');

    // --- navegador: estructura de la curva --------------------------------
    const montos = await ev(`[...document.querySelectorAll('[data-trafico]')].map((n) => ({
      unidad: n.getAttribute('data-trafico'),
      estado: n.getAttribute('data-estado'),
      barras: n.querySelectorAll('[data-trafico-punto]').length,
      huecos: n.querySelectorAll('[data-trafico-punto][data-cubierto="no"]').length,
      medidos: n.querySelectorAll('[data-trafico-punto][data-cubierto="si"]').length,
      vivas: n.querySelectorAll('[aria-live], [role="status"]').length,
      banda: (n.querySelector('[data-trafico-banda]')?.textContent ?? '').trim(),
      nivel: (n.querySelector('[data-trafico-nivel]')?.textContent ?? '').trim(),
      resumen: (n.querySelector('[data-trafico-resumen]')?.textContent ?? '').trim(),
      adentro: (n.querySelector('[data-trafico-adentro]')?.textContent ?? '').trim(),
      capacidad: (n.querySelector('[data-trafico-capacidad]')?.textContent ?? '').trim(),
      etiqueta: (n.querySelector('svg')?.getAttribute('aria-label') ?? ''),
      ayuda: (n.querySelector('[data-trafico-ayuda]')?.textContent ?? '').trim(),
      bandaOk: n.querySelectorAll('[data-trafico-punto]').length === 24,
    }))`);
    assert.equal(montos.length, 2);
    for (const m of montos) {
      ok(`[${m.unidad}] nada dentro vive en región aria-live`, m.vivas === 0, `vivas: ${m.vivas}`);
      ok(`[${m.unidad}] o curva de 24 horas o panel de sin datos`, (m.barras === 24 && m.bandaOk) || (m.barras === 0 && m.ayuda.length > 0), JSON.stringify(m));
    }
    const shell = montos.find((m) => m.unidad === 'surv');
    ok('el shell no afirma conteos', shell.adentro === '—' && shell.estado === 'sin-datos', JSON.stringify({ adentro: shell.adentro, estado: shell.estado }));

    // --- la isla hidrata al entrar al viewport (scroll) --------------------
    await ev(`document.querySelector('[data-trafico="surv"]').scrollIntoView({ block: 'center' })`);
    let hidratado = null;
    for (let i = 0; i < 16 && !hidratado; i++) {
      await sleep(500);
      const lectura = await ev(`(() => {
        const n = document.querySelector('[data-trafico="surv"]');
        const insignia = document.querySelector('[data-badge="surv"]');
        return {
          estado: n.getAttribute('data-estado'),
          adentro: n.querySelector('[data-trafico-adentro]')?.textContent,
          resumen: n.querySelector('[data-trafico-resumen]')?.textContent,
          etiqueta: n.querySelector('svg')?.getAttribute('aria-label'),
          huecos: n.querySelectorAll('[data-trafico-punto][data-cubierto="no"]').length,
          medidos: n.querySelectorAll('[data-trafico-punto][data-cubierto="si"]').length,
          viva: insignia?.getAttribute('data-viva'),
          titulo: insignia?.getAttribute('title'),
        };
      })()`);
      if (lectura.estado === 'ok' && lectura.adentro === '4') hidratado = lectura;
    }
    ok('la isla hidrata al hacerse visible', hidratado !== null, JSON.stringify(hidratado));
    ok('surv medido: hay hora con hueco y hora con dato', (hidratado?.huecos ?? 0) >= 1 && (hidratado?.medidos ?? 0) >= 1, JSON.stringify({ h: hidratado?.huecos, m: hidratado?.medidos }));
    ok('surv dice nivel y cuenta', /4 de 20 adentro/.test(hidratado?.resumen ?? ''), hidratado?.resumen ?? '');
    ok('surv trae la banda del día', /suele estar (movido|lleno) \d\d:00–\d\d:00/.test(hidratado?.etiqueta ?? ''), hidratado?.etiqueta ?? '');
    ok('la tarjeta y el widget no se contradicen', hidratado?.viva === 'si' && /En línea · 4\/20/.test(hidratado?.titulo ?? ''), JSON.stringify({ viva: hidratado?.viva, titulo: hidratado?.titulo }));

    // --- el bucle de refresco existe y no rompe ---------------------------
    const refresco = await ev(`(() => {
      const n = document.querySelector('[data-trafico]');
      const antes = n.getAttribute('data-estado');
      return { antes, url: '/api/presencia', tiene: !!n.getAttribute('data-intervalo') };
    })()`);
    ok('el montaje declara su intervalo', refresco.tiene === true);
    const api = await fetch(new URL('/api/presencia', URL_PAGINA)).then((r) => r.json()).catch(() => null);
    ok('/api/presencia responde con la flota', api && api.flota && api.flota.estado === 'ok', JSON.stringify(api?.flota?.estado));
    ok('/api/presencia lista un grupo por backend', api && api.grupos.length === 2, JSON.stringify(api?.grupos?.map((g) => [g.unidad, g.estado])));
    ok('/api/presencia no nombra a nadie', api && !/"(nick|uuid|sender)"/i.test(JSON.stringify(api)));

    const ruido = fallos.filter((f) => /trafico|presencia|presencia-client/i.test(String(f)));
    ok('sin errores de JS en el widget', ruido.length === 0, ruido.join(' | ').slice(0, 200));

    resumen();
  }
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
  try {
    closeDb();
  } catch {
    /* ya cerrada */
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}
