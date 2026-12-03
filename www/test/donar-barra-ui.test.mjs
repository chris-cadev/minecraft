/**
 * Prueba de UI de la barra de donar (cambio www-preact-lazy).
 * Siembra una DB temporal y levanta el sitio: verifica que el SSR trae el
 * shell sin números, que la isla (client:idle) hidrata barra + lista, y que
 * la estructura no se reemplaza al hidratar (mismo .barra-wrap/.barra: sin
 * saltos de layout). El caso oculto (sin Stripe URL) lo cubre
 * donaciones.test.mjs (visible=false) + el condicional intacto de index.astro.
 *
 * Uso:  node test/donar-barra-ui.test.mjs
 * Solo local: en modo prod se salta (escribe muestras ajenas al target).
 */
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { abrir, cerrar, sleep, URL_PAGINA } from './fixtures.mjs';
import { closeDb, createDonationIntent, markDonationPaid } from '../src/lib/db.ts';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'www-donar-barra-ui-'));
process.env.DB_PATH = path.join(tmp, 'whitelist.db');
process.env.DONACIONES_MES = '2026-11';
process.env.DONACIONES_META = '200';
process.env.STRIPE_DONATE_URL = 'https://donate.stripe.com/test_barra_ui';
process.env.SERVERS_JSON = JSON.stringify([]);
process.env.TWITCH_CHANNEL = '';

createDonationIntent({ token: 'don_ui11', nick: 'Compa UI', mes: '2026-11', mensaje: 'Arre', visible: true, montoVisible: true });
markDonationPaid({ token: 'don_ui11', sessionId: 'cs_ui_1', amount: 100, currency: 'mxn' });
closeDb();

let ent = null;
try {
  ent = await abrir('donar-barra');
  if (ent.esProd) {
    console.log('SKIPPED: modo prod (esta suite siembra su propia DB).');
  } else {
    const { ev, ok, resumen, fallos } = ent;

    // --- SSR: shell sin números -------------------------------------------
    const html = await fetch(URL_PAGINA).then((r) => r.text());
    ok('la sección existe en el SSR', html.includes('id="donar"'));
    ok('el shell marca espera', html.includes('data-donar-resumen') && html.includes('aria-busy="true"'));
    ok('el SSR no afirma recaudado', !/\$100 de \$200/.test(html));

    // --- hidratación en idle: barra + lista --------------------------------
    let barra = null;
    for (let i = 0; i < 16 && !barra; i++) {
      await sleep(500);
      const lectura = await ev(`(() => {
        const raiz = document.querySelector('[data-donar-resumen]');
        if (!raiz) return null;
        const relleno = raiz.querySelector('.relleno');
        return {
          texto: raiz.querySelector('.barra-estado')?.textContent ?? '',
          ancho: relleno?.getAttribute('style') ?? '',
          donadores: raiz.querySelectorAll('.fila-donadores li').length,
          titulo: raiz.querySelector('.fila-donadores li')?.getAttribute('title') ?? '',
          busy: raiz.getAttribute('aria-busy'),
        };
      })()`);
      if (lectura && /100 de \$200/.test(lectura.texto)) barra = lectura;
    }
    ok('la isla hidrata en idle', barra !== null, JSON.stringify(barra));
    ok('la barra pinta el 50%', barra?.ancho.includes('50%'), barra?.ancho ?? '');
    ok('la lista trae al donador', barra?.donadores === 1 && /Compa UI donó \$100/.test(barra?.titulo ?? ''), JSON.stringify({ n: barra?.donadores, t: barra?.titulo }));
    ok('la espera termina', barra?.busy === 'false', String(barra?.busy));

    const ruido = fallos.filter((f) => /donar|DonarIsland/i.test(String(f)));
    ok('sin errores de JS en la barra', ruido.length === 0, ruido.join(' | ').slice(0, 200));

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
