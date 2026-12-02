// Puerta de assets de marca (spec www-asset-delivery, change optimize-www-font-loading).
// Puro, sin build, sin red ni navegador: mira archivos del repo.
//
// Por qué existe: los cuatro inter-{400,600,700,800}-latin.woff2 eran el MISMO
// archivo variable duplicado, declarados como cuatro caras estáticas. Eso
// costaba 195 KiB de una fuente de 48 KiB y el CLS de la portada. Sin esta
// puerta, el próximo peso que alguien agregue reproduce el error en silencio.
//
// Uso: node test/assets.test.mjs   ( corre con `npm test` )
import assert from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WWW = fileURLToPath(new URL('..', import.meta.url));
const FONTS = join(WWW, 'public', 'fonts');
const PRESUPUESTO_FUENTES = 80 * 1024; // bytes totales en public/fonts/
const ANCHO_LOGO_MAX = 64; // px: 2x del hueco de 32x32 de .marca-logo

const woff2s = readdirSync(FONTS).filter((f) => f.endsWith('.woff2')).sort();
const firmas = woff2s.map((f) => ({
  nombre: f,
  md5: createHash('md5').update(readFileSync(join(FONTS, f))).digest('hex'),
  bytes: statSync(join(FONTS, f)).size,
}));

// -- (a) ni dos archivos de fuente con el mismo contenido --
const vistas = new Map();
const duplicados = [];
for (const f of firmas) {
  const previa = vistas.get(f.md5);
  if (previa) duplicados.push(`${previa} == ${f.nombre}`);
  else vistas.set(f.md5, f.nombre);
}
assert.equal(duplicados.length, 0, `fuentes duplicadas en public/fonts/: ${duplicados.join(', ')}`);

// -- (b) presupuesto de bytes del camino crítico --
const totalFuentes = firmas.reduce((acc, f) => acc + f.bytes, 0);
assert.ok(
  totalFuentes <= PRESUPUESTO_FUENTES,
  `public/fonts/ suma ${(totalFuentes / 1024).toFixed(1)} KiB (tope ${PRESUPUESTO_FUENTES / 1024} KiB): ${firmas.map((f) => `${f.nombre} ${f.bytes}B`).join(', ')}`,
);

// -- (c) Inter: una sola cara, con rango de peso, y el archivo existe --
const tokens = readFileSync(join(WWW, 'src', 'styles', 'tokens.css'), 'utf8');
const carasInter = [...tokens.matchAll(/@font-face\s*\{[^}]*font-family:\s*'Inter'[^}]*\}/g)];
assert.equal(carasInter.length, 1, `Inter declarado en ${carasInter.length} @font-face: debe ser uno solo con rango de peso`);
assert.match(
  carasInter[0][0],
  /font-weight:\s*\d+\s+\d+\s*;/,
  'el @font-face de Inter debe declarar un rango (font-weight: 100 900), no un peso fijo',
);
const urlInter = carasInter[0][0].match(/url\('([^']+)'\)/)[1];
assert.ok(!/-\d{3}-/.test(urlInter), `el nombre de fuente no debería incrustar un peso: ${urlInter}`);
assert.ok(existsSync(join(WWW, 'public', urlInter.replace(/^\//, ''))), `la fuente declarada no existe en public/: ${urlInter}`);

// -- (d) logo entregado a su tamaño de visualización --
const logo = readFileSync(join(WWW, 'public', 'logo.png'));
assert.equal(logo.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'logo.png no es un PNG');
const anchoLogo = logo.readUInt32BE(16);
const altoLogo = logo.readUInt32BE(20);
assert.ok(
  anchoLogo <= ANCHO_LOGO_MAX && altoLogo <= ANCHO_LOGO_MAX * 1.2,
  `logo.png mide ${anchoLogo}x${altoLogo}; debe caber en 2x del hueco de 32px (${ANCHO_LOGO_MAX}px)`,
);

// -- (e) hints de fuente: solo las caras del primer pliegue, y solo en el layout público --
const base = readFileSync(join(WWW, 'src', 'layouts', 'Base.astro'), 'utf8');
const admin = readFileSync(join(WWW, 'src', 'layouts', 'AdminBase.astro'), 'utf8');
const baseLinks = [...base.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]);
const hints = baseLinks.filter((t) => /rel="preload"/.test(t) && /as="font"/.test(t));
assert.equal(hints.length, 2, `Base.astro preloadea ${hints.length} fuentes: se acordaron 2 (Inter + Silkscreen 700)`);
for (const tag of hints) {
  const href = tag.match(/href="([^"]+)"/)[1];
  assert.ok(existsSync(join(WWW, 'public', href.replace(/^\//, ''))), `preload apunta a un archivo inexistente: ${href}`);
  assert.ok(/crossorigin/.test(tag), `el preload de ${href} falta crossorigin (sin él la fuente se descarga dos veces)`);
}
assert.equal(
  baseLinks.filter((t) => /rel="preload"/.test(t) && /as="font"/.test(t)).length > 2,
  false,
  'más de 2 hints de fuente en el primer pliegue: el presupuesto de preload está sobrado',
);
assert.equal(
  /rel="preload"[^>]*as="font"/.test(admin),
  false,
  'AdminBase.astro no debe preloadear fuentes (decisión 2.2: panel interno tras Basic Auth)',
);

console.log(
  `assets.test.mjs: OK (${woff2s.length} fuentes, ${(totalFuentes / 1024).toFixed(1)} KiB, logo ${anchoLogo}x${altoLogo}, 2 hints en Base)`,
);
