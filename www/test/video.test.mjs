/**
 * Prueba de UI del reproductor de vídeo (la mejora progresiva de
 * VideoPlayer.astro) en un navegador real (Chromium + CDP, sin dependencias
 * de npm). Cubre lo que la compilación no ve: el script retira `controls`,
 * el botón cubre el fotograma, un clic real alterna reproducción, el badge
 * vuelve al terminar, nadie muestra la duración, el token de 4px se aplica
 * y sin JS queda el markup original.
 *
 * Uso:  npm run test:ui:video   (npm run test:ui encadena las dos suites)
 * Requiere: `chromium` en el PATH (o CHROME_NODE=/ruta/al/navegador).
 * El cableado compartido vive en ./fixtures.mjs.
 */
import { abrir, cerrar, sleep } from './fixtures.mjs';

let ent = null;
try {
  ent = await abrir('video');
  const { ev, clic, send, ok, fallos } = ent;

  const NOMBRE_REPRODUCIR = 'Reproducir vídeo';
  const NOMBRE_PAUSAR = 'Pausar vídeo';
  const centroCaja = () => ev(`(() => {
    const r = document.querySelector('.video-caja').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);

  // 1. Mejora progresiva: con JS el script ya hizo su trabajo.
  const total = await ev(`document.querySelectorAll('video.captura-video').length`);
  ok('la página tiene 2 vídeos', total === 2, `encontrados: ${total}`);
  ok('un envoltorio por vídeo', await ev(`document.querySelectorAll('.video-caja').length`) === total);
  ok('un botón por vídeo', await ev(`document.querySelectorAll('.video-control').length`) === total);
  ok('controls retirado en todos', await ev(`[...document.querySelectorAll('video.captura-video')].every((v) => !v.hasAttribute('controls'))`));
  ok('poster y preload intactos', await ev(`[...document.querySelectorAll('video.captura-video')].every((v) => v.getAttribute('preload') === 'metadata' && v.hasAttribute('poster') && !v.autoplay)`));
  ok('nombre accesible inicial', await ev(`document.querySelector('.video-control').getAttribute('aria-label')`) === NOMBRE_REPRODUCIR, await ev(`document.querySelector('.video-control').getAttribute('aria-label')`));
  ok('estado inicial en pausado', await ev(`document.querySelector('.video-caja').dataset.estado`) === 'pausado');

  // 2. El botón es el fotograma entero y es a lo que se llega con el clic.
  await ev(`document.querySelectorAll('video.captura-video')[0].scrollIntoView({ block: 'center', behavior: 'instant' })`);
  await sleep(300);
  ok('el botón mide lo mismo que el vídeo', await ev(`(() => {
    const c = document.querySelector('.video-caja');
    const rv = c.querySelector('video').getBoundingClientRect();
    const rb = c.querySelector('.video-control').getBoundingClientRect();
    return Math.abs(rv.width - rb.width) < 1 && Math.abs(rv.height - rb.height) < 1;
  })()`));
  ok('nada tapa el botón (punto descentrado)', await ev(`(() => {
    const r = document.querySelector('.video-control').getBoundingClientRect();
    const el = document.elementFromPoint(r.x + r.width * 0.78, r.y + r.height * 0.74);
    return !!el && el.classList.contains('video-control');
  })()`));
  ok('bajo el centro está el badge, dentro del botón', await ev(`(() => {
    const r = document.querySelector('.video-control').getBoundingClientRect();
    const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!el && !!el.closest('.video-control');
  })()`));

  // 3. Radio: el token global de 4px llega al vídeo, a la tarjeta y al botón
  //    (si no, el anillo de foco dibujaría esquinas rectas sobre el vídeo).
  ok('el vídeo calcula 4px', await ev(`getComputedStyle(document.querySelector('video.captura-video')).borderRadius`) === '4px', await ev(`getComputedStyle(document.querySelector('video.captura-video')).borderRadius`));
  ok('una tarjeta calcula 4px', await ev(`getComputedStyle(document.querySelector('.guia')).borderRadius`) === '4px', await ev(`getComputedStyle(document.querySelector('.guia')).borderRadius`));
  ok('el botón calcula 4px', await ev(`getComputedStyle(document.querySelector('.video-control')).borderRadius`) === '4px');

  // 4. Sin duración en ninguna parte: el control no tiene texto (los glifos
  //    son CSS; el texto de reserva del <video> no se renderiza) y ningún
  //    pie de foto habla de segundos.
  ok('el control no muestra texto', await ev(`document.querySelector('.video-control').textContent.trim()`) === '', await ev(`document.querySelector('.video-control').textContent.trim()`));
  ok('ningún pie de foto menciona duración', await ev(`(() => {
    const pies = [...document.querySelectorAll('figcaption')].map((f) => f.textContent);
    return pies.length > 0 && pies.every((t) => !/segundo|Vídeo de/i.test(t));
  })()`));

  // 5. Clic real por coordenadas (no .click()): alterna y cambia el nombre.
  await clic(...Object.values(await centroCaja()).map(Math.round));
  await sleep(800);
  ok('el clic arranca la reproducción', await ev(`!document.querySelector('video.captura-video').paused`));
  ok('el nombre accesible pasa a pausar', await ev(`document.querySelector('.video-control').getAttribute('aria-label')`) === NOMBRE_PAUSAR, await ev(`document.querySelector('.video-control').getAttribute('aria-label')`));
  ok('estado reproducido', await ev(`document.querySelector('.video-caja').dataset.estado`) === 'reproduciendo');
  // Tras el clic real el puntero sigue sobre el fotograma: el ⏸ se revela,
  // que es como se descubre la acción oculta en escritorio.
  ok('el hover revela el ⏸ al reproducir', await ev(`getComputedStyle(document.querySelector('.video-badge')).opacity`) === '1');
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4 });
  await sleep(300);
  ok('sin hover el badge se oculta (el movimiento es el estado)', await ev(`getComputedStyle(document.querySelector('.video-badge')).opacity`) === '0');

  // 6. Al terminar vuelve la presentación de pausado, lista para repetir.
  // En prod la metadata puede tardar (túnel): se espera a loadedmetadata
  // antes de buscar el final, o el seek cae en duration=NaN (flake, no bug).
  const termino = await ev(`new Promise((resolver) => {
    const v = document.querySelector('video.captura-video');
    if (v.ended) return resolver(true);
    const reloj = setTimeout(() => resolver(v.ended), 8000);
    const alFinal = () => {
      clearTimeout(reloj);
      try {
        v.currentTime = Math.max(0, v.duration - 0.15);
      } catch {
        resolver(v.ended);
        return;
      }
      // En prod el último tramo puede rebufferizar (túnel): 15s en vez de 5s.
      v.addEventListener('ended', () => resolver(true), { once: true });
      setTimeout(() => resolver(v.ended), 15000);
    };
    if (Number.isFinite(v.duration) && v.duration > 0) alFinal();
    else v.addEventListener('loadedmetadata', alFinal, { once: true });
  })`);
  ok('el vídeo llega al final', termino);
  ok('al terminar vuelve a pausado', await ev(`document.querySelector('.video-caja').dataset.estado`) === 'pausado');
  ok('al terminar el nombre es reproducir', await ev(`document.querySelector('.video-control').getAttribute('aria-label')`) === NOMBRE_REPRODUCIR);
  await sleep(300); // la transición del badge dura 160 ms
  ok('al terminar el badge vuelve a verse', await ev(`getComputedStyle(document.querySelector('.video-badge')).opacity`) === '1');

  // 7. Segunda ronda: reproducir de nuevo (desde el inicio) y pausar.
  await clic(...Object.values(await centroCaja()).map(Math.round));
  await sleep(600);
  ok('el clic tras terminar reinicia', await ev(`!document.querySelector('video.captura-video').paused && !document.querySelector('video.captura-video').ended`));
  await clic(...Object.values(await centroCaja()).map(Math.round));
  await sleep(500);
  ok('el segundo clic pausa', await ev(`document.querySelector('video.captura-video').paused`));
  ok('el nombre vuelve a reproducir', await ev(`document.querySelector('.video-control').getAttribute('aria-label')`) === NOMBRE_REPRODUCIR);

  // 8. Sin JS el markup original se conserva: `controls` sigue ahí y no hay
  //    botón inventado (mejora progresiva, no dependencia).
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.reload', { ignoreCache: true });
  await sleep(2000);
  const sinJs = await ev(`(() => {
    const vs = [...document.querySelectorAll('video.captura-video')];
    return vs.length === 2 && vs.every((v) => v.hasAttribute('controls'));
  })()`);
  ok('sin JS: los 2 vídeos conservan controls', sinJs, await ev(`[...document.querySelectorAll('video.captura-video')].map((v) => v.hasAttribute('controls')).join(',')`));
  ok('sin JS: no se añade ningún botón', await ev(`document.querySelectorAll('.video-control, .video-caja').length`) === 0);
  await send('Emulation.setScriptExecutionDisabled', { value: false });

  // 9. Sin errores de consola en toda la sesión.
  ok('sin excepciones en consola', fallos.length === 0, fallos.join(' | '));

  ent.resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
