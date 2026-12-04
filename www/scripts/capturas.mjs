#!/usr/bin/env node
/**
 * capturas.mjs — regenera las capturas web del tutorial (Paso 1).
 *
 * Uso (desde www/):  npm run capturas
 * Requiere red para las dos páginas externas; las PNG resultantes están
 * versionadas y son la fuente de verdad: el sitio nunca las descarga.
 *
 * Huecos rellenables con esta captura (fuentes web reales):
 *   - Foto 1A · Descarga  → public/capturas/paso1-descarga-minecraft.png
 *   - Foto 1E · Java      → public/capturas/paso1-java-temurin.png
 *
 * Captura 2 (Paso 2): NO es imagen — ahí va el formulario real y reutilizable
 * `WhitelistFormCard.astro` montado en `Tutorial.astro` (prefijo "paso2-").
 *
 * Aporte manual publicado (Paso 3, fotos de la banda en
 * `public/capturas/paso3-*.png`; la 3C está sanitizada: sin notificación
 * del SO y sin dirección real):
 *   - Foto 3A · Menú      → public/capturas/paso3-menu-multijugador.png
 *   - Foto 3B · Añadir     → public/capturas/paso3-anadir-servidor.png
 *   - Foto 3C · Dirección  → public/capturas/paso3-pegar-direccion.png
 *   - Foto 3D · Entrar     → public/capturas/paso3-error-whitelist.png
 *     (pantalla “No estás en la whitelist de este servidor”; sin IP visible)
 *
 * Aporte manual publicado (Paso 1, foto de la banda en
 * `public/capturas/paso1-version-marcada.png`):
 *   - Foto 1B · Versión   → public/capturas/paso1-version-marcada.png
 *     (launcher oficial con Latest release 1.21.9 marcada; la leyenda
 *     remite a Discord para la estable vigente)
 *
 *
 * Después de regenerar o reemplazar cualquier PNG de esta carpeta, ejecutar
 * `npm run capturas:webp` (scripts/comprime-capturas.mjs): el sitio sirve los
 * .webp comprimidos y los .png quedan como fuente versionada.
 *
 * Foto 3D · Entrar ya publicada en ayuda.astro (`paso3-error-whitelist.png`):
 * no fabricar nada más; futuras fotos de la banda van como PNG + webp.
 *
 * Salida: viewport 1920×1080, deviceScaleFactor 1, locale es-ES (igual que
 * las capturas del Paso 4). Código de salida ≠ 0 si alguna captura falla.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const WWW = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SALIDA = path.join(WWW, 'public', 'capturas');
const NAVEGADOR = process.env.CHROME_NODE || '/usr/bin/chromium';

const VIEWPORT = { width: 1920, height: 1080 };
const CONTEXTO = {
  locale: 'es-ES',
  reducedMotion: 'reduce',
  viewport: VIEWPORT,
  deviceScaleFactor: 1,
  userAgent:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
};

const OBJETIVOS = [
  { url: 'https://www.minecraft.net/es-es/download', archivo: 'paso1-descarga-minecraft.png' },
  { url: 'https://adoptium.net/temurin/releases/', archivo: 'paso1-java-temurin.png' },
];

/** Navega con un reintento; una página externa puede fallar una vez. */
async function navegar(page, url) {
  let ultimo;
  for (let intento = 1; intento <= 2; intento++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
      return;
    } catch (err) {
      ultimo = err;
    }
  }
  throw ultimo;
}

/** Cierra avisos de cookies si los hay (no falla si no aparecen). */
async function cerrarAvisos(page) {
  const selectores = [
    '.cc-btn.cc-allow',
    'a:has-text("Allow")',
    'button:has-text("Aceptar todo")',
    'button:has-text("Aceptar todas")',
    'button:has-text("Accept all")',
    'button:has-text("Acepto")',
    '[id*="onetrust-accept-btn-handler"]',
  ].join(', ');
  // El aviso tarda en montarse: esperar a que exista (o agotar el plazo).
  const btn = page.locator(selectores).first();
  try {
    await btn.waitFor({ state: 'visible', timeout: 6000 });
  } catch {
    return; // sin aviso de cookies
  }
  await btn.click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(1500); // deja terminar la transición de ocultación
}

async function capturar(page, { url, archivo }) {
  await navegar(page, url);
  await cerrarAvisos(page);
  const destino = path.join(SALIDA, archivo);
  await page.screenshot({ path: destino, fullPage: false });
  console.log(`capturada → ${destino}`);
}

async function main() {
  await mkdir(SALIDA, { recursive: true });
  const navegador = await chromium.launch({
    executablePath: NAVEGADOR,
    headless: true,
  });
  try {
    const contexto = await navegador.newContext(CONTEXTO);
    const page = await contexto.newPage();
    for (const objetivo of OBJETIVOS) {
      await capturar(page, objetivo);
    }
  } finally {
    await navegador.close().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Fallo al capturar:', err?.message ?? err);
  process.exitCode = 1;
});
