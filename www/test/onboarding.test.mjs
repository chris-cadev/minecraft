/**
 * Prueba de fricción de entrada (cambio reduce-new-user-onboarding-friction,
 * actualizado por qa-landing-9-detalles: el Paso 1 es solo flujo oficial y
 * los side paths viven en /ayuda).
 * Renderiza la portada y verifica las cuatro decisiones sin tocar nada:
 *  1. La lista "¿Qué necesitas?" incluye Discord y la etiqueta cuenta bien.
 *  2. Paso 1 no ofrece Java ni launchers gratis inline; solo enlaza a
 *     /ayuda#launchers-gratis y /ayuda#java. El enlace adoptium vive en /ayuda.
 *  3. A 390px aparece la fila de atajos (nav "Atajos de la guía"), cada chip
 *     mide >=44px y su destino existe; en escritorio la fila no se muestra.
 *  4. Las capturas servidas son .webp dentro del presupuesto: cada archivo
 *     <=500 KB y el total de las 7 <=2 MB (se miden los compromisos del repo).
 *
 * Uso:
 *   node test/onboarding.test.mjs
 * Solo local usa build+preview; con E2E_BASE_URL apuntando a prod es
 * comprobación de solo lectura sobre lo desplegado (mismo arnés que las otras).
 */
import { statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrir, cerrar } from './fixtures.mjs';

const WWW = fileURLToPath(new URL('..', import.meta.url));
const DIR = join(WWW, 'public', 'capturas');
const LIMITE_ARCHIVO = 500 * 1024;
const LIMITE_TOTAL = 2 * 1024 * 1024;

let ent = null;
try {
  ent = await abrir('onboarding');
  const { ev, send, ok, resumen, sleep } = { ...ent, sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };

  // -- 4. Presupuesto de capturas (sin navegador: los archivos del repo) --
  const webps = readdirSync(DIR).filter((f) => f.endsWith('.webp')).sort();
  ok('siete rendiciones .webp', webps.length === 7, webps.join(','));
  const tam = webps.map((f) => statSync(join(DIR, f)).size);
  ok('cada .webp <= 500 KB', tam.every((b) => b <= LIMITE_ARCHIVO), `bytes: ${tam.join(',')}`);
  const total = tam.reduce((a, b) => a + b, 0);
  ok('total .webp <= 2 MB', total <= LIMITE_TOTAL, `total: ${(total / 1024).toFixed(1)} KB`);

  // -- HTML: lo que ve quien no ejecuta JS --
  const html = await fetch(ent.URL_PAGINA).then((r) => r.text());
  ok('Paso 1 sin botón Descargar Java', !/descargas[\s\S]{0,600}?adoptium/.test(html));
  if (ent.esProd) {
    ok('la nota condicional mantiene adoptium', html.includes('https://adoptium.net/temurin/releases/'));
  } else {
    ok('Paso 1 enlaza a /ayuda (launchers y java)', html.includes('/ayuda#launchers-gratis') && html.includes('/ayuda#java'), 'sin links a /ayuda');
    const ayuda = await fetch(ent.URL_PAGINA + 'ayuda').then((r) => r.text());
    ok('/ayuda responde 200 con sus tres anchors', ayuda.includes('id="launchers-gratis"') && ayuda.includes('id="java"') && ayuda.includes('id="errores"'));
    ok('adoptium vive en /ayuda, no en el landing', ayuda.includes('https://adoptium.net/temurin/releases/') && !html.includes('https://adoptium.net/temurin/releases/'));
  }
  ok('figuras del tutorial usan .webp', html.includes('/capturas/paso3-menu-multijugador.webp') && !html.includes('/capturas/paso3-menu-multijugador.png'));

  // -- DOM desktop (viewport inicial 1280 del arnés) --
  const checklist = await ev(`(() => {
    const arte = document.querySelector('[aria-label="Resumen de lo que necesitas"]');
    const li = Array.from(arte.querySelectorAll('li'));
    const etiqueta = arte.querySelector('.etiqueta');
    return {
      items: li.length,
      texto: li.map((x) => x.textContent),
      etiqueta: etiqueta ? etiqueta.textContent.trim() : null,
    };
  })()`);
  ok('la checklist tiene 6 cosas', checklist.items === 6, `items: ${checklist.items}`);
  ok('la etiqueta dice "6 cosas"', checklist.etiqueta === '6 cosas', `etiqueta: ${checklist.etiqueta}`);
  ok('la etiqueta coincide con el número de ítems', checklist.etiqueta === `${checklist.items} cosas`);
  ok('Discord está entre los requisitos', checklist.texto.some((t) => /Discord/.test(t)), checklist.texto.join(' | ').slice(0, 120));

  const navPaso1 = await ev(`(() => {
    const d = document.querySelector('.descargas');
    return {
      enlaces: Array.from(d.querySelectorAll('a')).map((a) => a.getAttribute('href')),
      adoptium: Array.from(d.querySelectorAll('a')).some((a) => (a.getAttribute('href') || '').includes('adoptium')),
    };
  })()`);
  ok('el cluster de Paso 1 no enlaza adoptium', !navPaso1.adoptium, navPaso1.enlaces.join(','));
  if (ent.esProd) {
    ok('el cluster conserva Minecraft + launchers gratis', navPaso1.enlaces.length === 2, navPaso1.enlaces.join(','));
  } else {
    ok('el cluster conserva Descargar + link a /ayuda', navPaso1.enlaces.length === 2 && navPaso1.enlaces.some((e) => e.includes('/ayuda#launchers-gratis')), navPaso1.enlaces.join(','));
  }

  const chipsEscritorio = await ev(`(() => {
    const n = document.querySelector('nav[aria-label="Atajos de la guía"]');
    return n ? { existe: true, visible: n.getBoundingClientRect().height > 0 } : { existe: false };
  })()`);
  ok('en escritorio la fila de atajos está oculta', chipsEscritorio.existe && !chipsEscritorio.visible, JSON.stringify(chipsEscritorio));

  // -- DOM móvil a 390px --
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const movil = await ev(`(() => {
    const n = document.querySelector('nav[aria-label="Atajos de la guía"]');
    if (!n) return { existe: false };
    const cs = getComputedStyle(n);
    const chips = Array.from(n.querySelectorAll('a')).map((a) => {
      const r = a.getBoundingClientRect();
      const destino = a.getAttribute('href').slice(1);
      return { alto: Math.round(r.height), resuelve: !!document.getElementById(destino), texto: a.textContent.trim() };
    });
    const navLink = document.querySelector('.nav a.enlace-secundario');
    return {
      existe: true,
      visible: cs.display !== 'none' && n.getBoundingClientRect().height > 0,
      chips,
      navOculta: !navLink || navLink.getBoundingClientRect().height === 0,
    };
  })()`);
  ok('a 390px la fila de atajos es visible', movil.existe && movil.visible, JSON.stringify(movil).slice(0, 140));
  ok('a 390px la nav del header sigue oculta', movil.navOculta === true);
  ok('los cinco atajos apuntan a secciones existentes', movil.chips && movil.chips.length === 5 && movil.chips.every((c) => c.resuelve), JSON.stringify((movil.chips || []).map((c) => c.texto)));
  ok('cada atajo mide >= 44px de alto', movil.chips && movil.chips.every((c) => c.alto >= 44), JSON.stringify((movil.chips || []).map((c) => c.alto)));

  // -- sin excepciones de página --
  ok('sin excepciones JS en la portada', ent.fallos.length === 0, ent.fallos.join(' | ').slice(0, 160));

  resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
