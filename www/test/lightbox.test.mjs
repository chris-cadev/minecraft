/**
 * Prueba de UI del Lightbox en un navegador real (Chromium + CDP, sin dependencias
 * de npm). Cubre lo que un test unitario no ve: foco, teclado, scroll y copy táctil.
 *
 * Uso:  npm run test:ui
 * Requiere: `chromium` en el PATH (o CHROME_NODE=/ruta/al/navegador).
 * El cableado compartido (build, preview, navegador, CDP) vive en ./fixtures.mjs.
 */
import { abrir, cerrar, sleep } from './fixtures.mjs';

let ent = null;
try {
  ent = await abrir('lightbox');
  const { ev, clic, tecla, send, ok, fallos } = ent;

  await ev(`window.scrollTo(0, 1500)`);
  await sleep(300);

  // La página puede ganar o perder capturas: el test no depende de cuántas haya.
  const total = await ev(`document.querySelectorAll('figure.captura > img').length`);
  ok('hay al menos 2 capturas en el tutorial', total >= 2, `encontradas: ${total}`);

  // 1. Mejora progresiva: sin JS no cambia nada; con JS todas quedan activadas.
  ok('todas las capturas se activan', await ev(`document.querySelectorAll('figure.captura > img.js-zoom').length`) === total);
  ok('distintivo "Ampliar" en cada una', await ev(`document.querySelectorAll('.js-zoom-signo').length`) === total);
  ok('rol button + tabindex + aria-haspopup', await ev(`(() => {
    const imgs = [...document.querySelectorAll('figure.captura > img')];
    return imgs.length > 0 && imgs.every((i) => i.getAttribute('role') === 'button' && i.tabIndex === 0 && i.getAttribute('aria-haspopup') === 'dialog');
  })()`));
  ok('cursor zoom-in aplicado por CSS', await ev(`getComputedStyle(document.querySelector('figure.captura > img')).cursor`) === 'zoom-in');

  // 2. Apertura con clic real (coordenadas, no .click()).
  await ev(`document.querySelectorAll('figure.captura > img')[0].scrollIntoView({block:'center', behavior:'instant'})`);
  await sleep(300);
  const r0 = await ev(`(() => { const r = document.querySelectorAll('figure.captura > img')[0].getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  ok('la 1ª imagen es clicable (nada la tapa)', (await ev(`(() => { const r = document.querySelectorAll('figure.captura > img')[0].getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width/2, r.y + r.height/2); return el ? el.tagName : 'NINGUNO'; })()`)) === 'IMG');
  const yPrevio = await ev(`window.scrollY`);
  await clic(Math.round(r0.x), Math.round(r0.y));
  await sleep(400);

  const mismaImagen = (i) => ev(`(() => {
    const d = document.querySelector('[data-lightbox-imagen]');
    const s = document.querySelectorAll('figure.captura > img')[${i}];
    const a = d.currentSrc || d.src;
    const b = s.currentSrc || s.src;
    try { return new URL(a).pathname === new URL(b).pathname; } catch { return a === b; }
  })()`);

  ok('el diálogo abre', await ev(`document.querySelector('[data-lightbox]').open`));
  ok('muestra la 1ª imagen', await mismaImagen(0));
  ok(`contador "1 / ${total}"`, await ev(`document.querySelector('[data-lightbox-contador]').textContent`) === `1 / ${total}`);
  ok('pie de foto tomado del figcaption', await ev(`(() => {
    const cap = document.querySelectorAll('figure.captura > img')[0].closest('figure').querySelector('figcaption');
    return (cap ? cap.textContent.trim() : '') === document.querySelector('[data-lightbox-pie]').textContent;
  })()`));
  ok('el foco entra en la imagen ampliada', await ev(`document.activeElement === document.querySelector('[data-lightbox-imagen]')`));
  ok('flechas visibles con varias imágenes', await ev(`!document.querySelector('[data-lightbox-anterior]').hidden && !document.querySelector('[data-lightbox-siguiente]').hidden`));
  ok('el diálogo es modal (:modal)', await ev(`document.querySelector('[data-lightbox]').matches(':modal')`));

  // 3. El fondo no se mueve mientras está abierto (no se pierde el sitio).
  ok('scroll del fondo bloqueado', await ev(`document.documentElement.style.overflow`) === 'hidden');
  for (let i = 0; i < 5; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 400, deltaX: 0, deltaY: 300 });
    await sleep(80);
  }
  const yTrasRueda = await ev(`window.scrollY`);
  ok('la rueda no mueve el fondo', yTrasRueda === yPrevio, `antes=${yPrevio} ahora=${yTrasRueda}`);

  // 4. Clic sobre la imagen ampliada NO la cierra.
  const rd = await ev(`(() => { const r = document.querySelector('[data-lightbox-imagen]').getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  await clic(Math.round(rd.x), Math.round(rd.y));
  await sleep(250);
  ok('clic en la imagen no cierra', await ev(`document.querySelector('[data-lightbox]').open`));

  // 5. Navegación con flechas del teclado.
  await tecla('ArrowRight', 'ArrowRight', 39);
  await sleep(300);
  ok(`flecha → pasa a la 2ª imagen`, await ev(`document.querySelector('[data-lightbox-contador]').textContent`) === `2 / ${total}`);
  ok('la 2ª imagen coincide con la 2ª captura', total > 1 ? await mismaImagen(1) : true);
  ok('el pie se actualiza', await ev(`(() => {
    const caps = [...document.querySelectorAll('figure.captura > img')].map((i) => { const c = i.closest('figure').querySelector('figcaption'); return c ? c.textContent.trim() : ''; });
    return caps[1] === document.querySelector('[data-lightbox-pie]').textContent;
  })()`));
  await tecla('ArrowLeft', 'ArrowLeft', 37);
  await sleep(250);
  ok('flecha ← vuelve a la 1ª', await ev(`document.querySelector('[data-lightbox-contador]').textContent`) === `1 / ${total}`);

  // 6. Botón siguiente con clic real.
  const rf = await ev(`(() => { const r = document.querySelector('[data-lightbox-siguiente]').getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`);
  await clic(Math.round(rf.x), Math.round(rf.y));
  await sleep(300);
  ok('clic en la flecha → cambia de imagen', await ev(`document.querySelector('[data-lightbox-contador]').textContent`) === `2 / ${total}`);
  await tecla('ArrowLeft', 'ArrowLeft', 37);
  await sleep(250);

  // 7. Clic fuera de la imagen cierra (y solo fuera).
  const puntoFuera = await ev(`(() => {
    const d = document.querySelector('[data-lightbox]');
    const cuerpo = d.querySelector('[data-lightbox-cuerpo]');
    const r = cuerpo.getBoundingClientRect();
    for (let x = 20; x < innerWidth; x += 30) {
      for (let y = r.top + 10; y < r.bottom - 10; y += 30) {
        const el = document.elementFromPoint(x, y);
        if (el === cuerpo || el === d) return { x: Math.round(x), y: Math.round(y) };
      }
    }
    return null;
  })()`);
  ok('hay zona de clic fuera de la imagen', puntoFuera !== null);
  if (puntoFuera) await clic(puntoFuera.x, puntoFuera.y);
  await sleep(300);
  ok('clic fuera cierra el diálogo', !(await ev(`document.querySelector('[data-lightbox]').open`)));
  ok('el scroll del fondo se desbloquea', await ev(`document.documentElement.style.overflow`) === '');
  const yFinal = await ev(`window.scrollY`);
  ok('la posición de scroll se conserva', yFinal === yPrevio, `antes=${yPrevio} ahora=${yFinal}`);
  ok('el foco vuelve a la imagen de origen', await ev(`document.activeElement === document.querySelectorAll('figure.captura > img')[0]`));

  // 8. Apertura con Enter y cierre con Escape.
  await ev(`document.querySelectorAll('figure.captura > img')[0].focus()`);
  await tecla('Enter', 'Enter', 13);
  await sleep(300);
  ok('Enter abre el diálogo', await ev(`document.querySelector('[data-lightbox]').open`));
  await tecla('Escape', 'Escape', 27);
  await sleep(300);
  ok('Escape cierra el diálogo', !(await ev(`document.querySelector('[data-lightbox]').open`)));
  ok('y el foco vuelve a la imagen', await ev(`document.activeElement === document.querySelectorAll('figure.captura > img')[0]`));

  // 9. Copy según el dispositivo: sin teclado no se habla de Esc ni de flechas.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await ev(`document.querySelectorAll('figure.captura > img')[0].click()`);
  await sleep(300);
  const ayudaTactil = await ev(`document.querySelector('[data-lightbox-ayuda]').textContent`);
  ok('aviso adaptado a dispositivo táctil', ayudaTactil.includes('Toca ‹ ›') && !ayudaTactil.includes('Esc'), ayudaTactil);
  await ev(`document.querySelector('[data-lightbox]').close()`);
  await send('Emulation.setEmulatedMedia', { features: [] });
  await sleep(200);

  // 10. Sin errores de consola.
  ok('sin excepciones en consola', fallos.length === 0, fallos.join(' | '));

  ent.resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
