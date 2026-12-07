/**
 * Prueba de UI de los embeds de YouTube (/videos y teaser #videos) en un
 * navegador real (Chromium + CDP, sin dependencias de npm). Cubre la
 * regresión del "cuadrito": tras picar play, el iframe inyectado por JS
 * debe llenar el marco 16/9 completo, no quedarse en su tamaño por defecto
 * (300×150). Raíz del bug: un <style> con alcance de Astro jamás aplica a
 * nodos que crea el script (sin `data-astro-cid`); esos estilos viven en
 * `src/styles/embeds.css` global (ver su cabecera).
 *
 * Solo lectura (apta para prod con E2E_BASE_URL): el clic usa
 * preventDefault, no sale a YouTube ni toca la BD.
 *
 * Uso:  node test/video-youtube.test.mjs
 *       E2E_BASE_URL=https://mc.chrislabs.net/ node test/video-youtube.test.mjs
 * El cableado compartido (build/preview/navegador/CDP) vive en ./fixtures.mjs.
 */
import { abrir, cerrar, sleep } from './fixtures.mjs';

let ent = null;
try {
  ent = await abrir('video-youtube');
  const { ev, clic, send, ok } = ent;
  const ESPERA = ent.esProd ? 5000 : 2500;

  // 1. La página scrolleable carga con los 2 videos del catálogo.
  await send('Page.navigate', { url: `${ent.URL_PAGINA}videos` });
  await sleep(ESPERA);
  ok('/videos responde con su título', await ev(`document.title.includes('Videos')`), await ev(`document.title`));
  const total = await ev(`document.querySelectorAll('[data-youtube]').length`);
  ok('la página trae 2 fachadas', total === 2, `encontradas: ${total}`);
  ok('sin iframes antes del clic', await ev(`document.querySelectorAll('.video-youtube iframe').length`) === 0);

  // 2. Sin JS, las fachadas son enlaces con UTM (medición saliente).
  ok('fachadas con UTM a YouTube', await ev(`[...document.querySelectorAll('.video-fachada')].every((a) => a.href.includes('youtu.be/') && a.href.includes('utm_source=mc.chrislabs.net'))`));

  // 3. Clic real en la primera fachada: se inyecta el iframe nocookie.
  await ev(`document.querySelector('.video-fachada').scrollIntoView({ block: 'center', behavior: 'instant' })`);
  await sleep(400);
  const centro = await ev(`(() => {
    const r = document.querySelector('.video-fachada').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  await clic(Math.round(centro.x), Math.round(centro.y));
  await sleep(1500);
  const src = await ev(`document.querySelector('.video-youtube iframe')?.src ?? ''`);
  ok('el clic inyecta el iframe', src.includes('youtube-nocookie.com/embed/'), src.slice(0, 90));
  ok('el iframe es del primer video', src.includes('Or7F8pXlktk'), src.slice(0, 90));
  ok('la segunda fachada sigue intacta', await ev(`document.querySelectorAll('.video-youtube iframe').length`) === 1);

  // 4. Regresión del cuadrito: el iframe llena la caja de contenido del
  //    marco 16/9 (tolerancia 2px por el borde de 1px de la caja).
  ok('el iframe llena el marco (±2px)', await ev(`(() => {
    const caja = document.querySelector('.video-youtube');
    const marco = caja.querySelector('iframe').getBoundingClientRect();
    const rc = caja.getBoundingClientRect();
    return Math.abs(marco.width - rc.width) <= 2 && Math.abs(marco.height - rc.height) <= 2;
  })()`), await ev(`(() => {
    const c = document.querySelector('.video-youtube').getBoundingClientRect();
    const r = document.querySelector('.video-youtube iframe').getBoundingClientRect();
    return 'caja ' + Math.round(c.width) + 'x' + Math.round(c.height) + ' iframe ' + Math.round(r.width) + 'x' + Math.round(r.height);
  })()`));
  ok('el iframe no es el tamaño por defecto 300x150', await ev(`(() => {
    const r = document.querySelector('.video-youtube iframe').getBoundingClientRect();
    return !(Math.abs(r.width - 300) < 1 && Math.abs(r.height - 150) < 1);
  })()`));

  // 5. Sin JS el markup original se conserva: enlaces, cero iframes.
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.reload', { ignoreCache: true });
  await sleep(2500);
  ok('sin JS: 2 fachadas-enlace', await ev(`document.querySelectorAll('.video-fachada[href*="youtu.be"]').length`) === 2);
  ok('sin JS: cero iframes', await ev(`document.querySelectorAll('.video-youtube iframe').length`) === 0);
  await send('Emulation.setScriptExecutionDisabled', { value: false });

  // 6. Sin errores de consola en toda la sesión.
  ok('sin excepciones en consola', ent.fallos.length === 0, ent.fallos.join(' | ').slice(0, 300));

  ent.resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
