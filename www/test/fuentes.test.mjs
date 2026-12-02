/**
 * Prueba de carga de fuentes (cambio optimize-www-font-loading, spec
 * www-asset-delivery). Renderiza la portada y verifica cuatro cosas sin tocar
 * nada:
 *  1. El head emitido lleva exactamente dos hints de fuente (Inter variable +
 *     Silkscreen 700), con crossorigin, antes de la primera hoja de estilo.
 *  2. La cara que no pinta en el primer pliegue (silkscreen-400) NO va hinted.
 *  3. El navegador descarga tres woff2 (antes seis) y ninguna URL vieja de
 *     inter-{400,600,700,800} aparece en el documento.
 *  4. Inter queda registrado como una sola cara con rango de peso, y los pesos
 *     que usan las hojas (400/600/700/800) siguen resolviendo.
 *
 * Un hint que no coincide con lo que pide el CSS se vería aquí como un cuarto
 * recurso descargado: ese es el motivo de contar recursos y no solo mirar el
 * markup (la puerta rápida vive en test/assets.test.mjs).
 *
 * Uso:
 *   node test/fuentes.test.mjs
 * Solo local usa build+preview; con E2E_BASE_URL apuntando a prod es
 * comprobación de solo lectura sobre lo desplegado.
 */
import { abrir, cerrar } from './fixtures.mjs';

let ent = null;
try {
  ent = await abrir('fuentes');
  const { ev, ok, resumen } = ent;

  // -- 1 y 2: el head tal como sale del servidor, no del fuente --
  const html = await fetch(ent.URL_PAGINA).then((r) => r.text());
  const head = html.slice(0, html.indexOf('</head>'));
  const tags = head.match(/<link\b[^>]*>/g) || [];
  const hints = tags.filter((t) => /rel="preload"/.test(t) && /as="font"/.test(t));

  ok('dos hints de fuente en el head emitido', hints.length === 2, `hints: ${hints.length}`);
  ok(
    'los hints son Inter variable y Silkscreen 700',
    hints.some((t) => /inter-latin\.woff2/.test(t)) && hints.some((t) => /silkscreen-700-latin\.woff2/.test(t)),
    hints.join(' | ').slice(0, 160),
  );
  ok('cada hint lleva crossorigin (sin eso la fuente se pide dos veces)', hints.every((t) => /crossorigin/.test(t)));
  ok('silkscreen-400 no va hinted (debajo del pliegue)', !hints.some((t) => /silkscreen-400/.test(t)));

  const cssIdx = tags.findIndex((t) => /rel="stylesheet"/.test(t));
  const hintIdx = tags.findIndex((t) => /rel="preload"/.test(t) && /as="font"/.test(t));
  ok('los hints van antes que la primera hoja de estilo', cssIdx > -1 && hintIdx > -1 && hintIdx < cssIdx, `hint@${hintIdx} css@${cssIdx}`);
  ok(
    'ninguna URL vieja de Inter por peso sigue en el documento',
    !/inter-(100|200|300|400|500|600|700|800|900)-latin/.test(html),
    (html.match(/inter-\d+-latin\.woff2/g) || []).join(','),
  );

  // -- 3: lo que Chromium realmente descargó --
  const carga = await ev(`(async () => {
    await document.fonts.ready;
    const recursos = performance.getEntriesByType('resource')
      .filter((e) => e.name.endsWith('.woff2'))
      .map((e) => e.name.split('/').pop());
    const caras = [...document.fonts].map((f) => ({ fam: f.family, peso: f.weight, estado: f.status }));
    const mide = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      return cs.fontFamily.split(',')[0].replace(/["']/g, '') + '/' + cs.fontWeight;
    };
    return {
      recursos,
      caras,
      pesos: {
        h1: mide('#titulo-guia'),
        kicker: mide('.kicker'),
        parrafo: mide('.subtitulo'),
        nav: mide('.nav a'),
      },
      sinInter: !!(document.fonts.check('700 16px Inter') && document.fonts.check('400 16px Inter')),
    };
  })()`);

  const unicos = [...new Set(carga.recursos)].sort();
  ok('tres woff2 descargados (antes seis)', unicos.length === 3, unicos.join(','));
  ok('una sola cara Inter registrada', carga.caras.filter((c) => /Inter/i.test(c.fam)).length === 1, JSON.stringify(carga.caras.filter((c) => /Inter/i.test(c.fam))));
  ok(
    'Inter declarado con rango de peso',
    /^\d+\s+\d+$/.test((carga.caras.find((c) => /Inter/i.test(c.fam)) || {}).peso || ''),
    `peso: ${(carga.caras.find((c) => /Inter/i.test(c.fam)) || {}).peso}`,
  );
  ok('la cara Silkscreen del h1 quedó cargada', carga.caras.some((c) => /Silkscreen/i.test(c.fam) && c.estado === 'loaded'), JSON.stringify(carga.caras.map((c) => c.fam + ':' + c.estado)));
  ok('los pesos de las hojas siguen resolviendo', JSON.stringify(carga.pesos) === JSON.stringify({ h1: 'Silkscreen/700', kicker: 'Inter/800', parrafo: 'Inter/400', nav: 'Inter/600' }), JSON.stringify(carga.pesos));
  ok('document.fonts.check valida 400 y 700 de Inter', carga.sinInter === true);

  ok('sin excepciones JS en la portada', ent.fallos.length === 0, ent.fallos.join(' | ').slice(0, 160));

  resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
