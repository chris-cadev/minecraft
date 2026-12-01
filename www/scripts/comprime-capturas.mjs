#!/usr/bin/env node
/**
 * comprime-capturas.mjs — genera los WebP servidos a partir de los PNG versionados.
 *
 * Uso (desde www/):  npm run capturas:webp
 *
 * Fuente de verdad: los PNG de public/capturas/ (los regenera `npm run capturas`
 * o los aporta la banda a mano). Este script SOLO comprime: el sitio sirve los
 * .webp, los .png se conservan como originales sanitizables.
 *
 * Comando de conversión grabado (reproducible fuera del repo, misma idea que el
 * ffmpeg de los vídeos demo — openspec www-site "Tutorial capture payload budget"):
 *
 *   ffmpeg -i <src>.png -vf "scale=1280:-1:flags=lanczos" -c:v libwebp -quality 78 <src>.webp
 *
 * Puertas duras (fallan con código ≠ 0):
 *   - cada .webp <= 500 KB
 *   - total de los 7 .webp <= 2 MB
 * Tras regenerar un PNG, volver a correr este script y revisar en el navegador
 * que las flechas rojas de anotación siguen siendo legibles (subir -quality
 * por archivo si hace falta, sin pasar de las puertas).
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WWW = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const DIR = path.join(WWW, 'public', 'capturas');
const LIMITE_ARCHIVO = 500 * 1024; // 500 KB
const LIMITE_TOTAL = 2 * 1024 * 1024; // 2 MB
const CALIDAD = Number(process.env.WEBP_QUALITY || 78);

const pngs = readdirSync(DIR).filter((f) => f.endsWith('.png')).sort();
if (pngs.length === 0) {
  console.error(`Sin PNG en ${DIR}`);
  process.exit(1);
}

let total = 0;
let fallos = 0;
for (const archivo of pngs) {
  const src = path.join(DIR, archivo);
  const dest = path.join(DIR, archivo.replace(/\.png$/, '.webp'));
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-i', src,
    '-vf', 'scale=1280:-1:flags=lanczos',
    '-c:v', 'libwebp', '-quality', String(CALIDAD),
    dest,
  ], { stdio: 'inherit' });
  const bytes = statSync(dest).size;
  total += bytes;
  const ok = bytes <= LIMITE_ARCHIVO;
  if (!ok) fallos++;
  console.log(`${ok ? '✓' : '✗'} ${path.basename(dest).padEnd(34)} ${(bytes / 1024).toFixed(1).padStart(8)} KB`);
}

const totalOk = total <= LIMITE_TOTAL;
console.log(`\nTotal: ${(total / 1024 / 1024).toFixed(2)} MB de 2 MB (quality ${CALIDAD})`);
if (!totalOk) fallos++;
if (fallos > 0) {
  console.error('Fuera de presupuesto: revisa calidad/anchura por archivo.');
  process.exit(1);
}
