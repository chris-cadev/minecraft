/**
 * Prueba de UI del directo (/directo) en un navegador real (Chromium + CDP,
 * sin dependencias de npm). Cubre el embed de Twitch: contenedor SSR,
 * invariante parent==host visible e iframes de reproductor y chat con el
 * parent correcto.
 *
 * Solo lectura (apta para prod con E2E_BASE_URL): no envía formularios ni
 * toca la BD. En local el parent es localhost y coincide; en prod debe ser
 * el host público — si difiere, Twitch rechaza el iframe y el directo
 * "no se despliega".
 *
 * Uso:  node test/directo.test.mjs
 *       E2E_BASE_URL=https://mc.chrislabs.net/ node test/directo.test.mjs
 * El cableado compartido (build/preview/navegador/CDP) vive en ./fixtures.mjs.
 */
import { abrir, cerrar, sleep } from './fixtures.mjs';

let ent = null;
try {
  ent = await abrir('directo');
  const { ev, ok, send, fallos, logs, URL_PAGINA } = ent;
  // Más latencia en prod (túnel + edge): esperas más generosas que en local.
  const ESPERA = ent.esProd ? 5000 : 2500;

  // 1. La página del directo carga (200 con su título propio).
  await send('Page.navigate', { url: `${URL_PAGINA}directo` });
  await sleep(ESPERA);
  ok('/directo responde con su título', await ev(`document.title.includes('Directo')`), await ev(`document.title`));

  // 2. Guardas del SSR: contenedor + canal (si falta el canal, TWITCH_CHANNEL
  //    está vacío en ese entorno y nada de lo siguiente aplica).
  ok('hay contenedor de directo', await ev(`!!document.querySelector('[data-directo]')`));
  const canal = await ev(`document.querySelector('[data-directo]')?.dataset.canal ?? ''`);
  ok('el contenedor trae canal válido', /^[a-z0-9_]{4,25}$/.test(canal), `canal=${canal}`);

  // 3. Invariante crítica del embed: Twitch solo acepta el iframe cuando el
  //    `parent` coincide con el host que sirve la página.
  const parent = await ev(`document.querySelector('[data-directo]')?.dataset.parent ?? ''`);
  const host = await ev(`window.location.hostname`);
  ok('data-parent coincide con el host visible', parent === host, `parent=${parent} host=${host}`);

  // 4. Iframes inyectados por JS con el parent correcto.
  const srcRep = await ev(`document.querySelector('[data-directo-reproductor] iframe')?.src ?? ''`);
  ok('reproductor inyectado', srcRep.includes('player.twitch.tv/'), srcRep.slice(0, 90));
  ok('reproductor con parent correcto', srcRep.includes(`parent=${host}`), srcRep.slice(0, 120));
  const srcChat = await ev(`document.querySelector('[data-directo-chat] iframe')?.src ?? ''`);
  ok('chat inyectado', srcChat.includes('/embed/') && srcChat.includes('/chat'), srcChat.slice(0, 90));
  ok('chat con parent correcto', srcChat.includes(`parent=${host}`), srcChat.slice(0, 120));

  // 5. Rescate visible si Twitch bloquea: enlaces para abrir/seguir el canal.
  ok('hay rescate con enlaces a Twitch', await ev(`document.querySelectorAll('.directo-rescate a[href^="https://www.twitch.tv/"]').length >= 2`));

  // 6. Sin errores de consola en toda la sesión.
  ok('sin excepciones en consola', fallos.length === 0, fallos.join(' | ').slice(0, 300));

  // 7. Sin bloqueos del embed por CSP: si el parent no coincide, Twitch
  //    responde con frame-ancestors del parent erróneo y el navegador tumba
  //    los iframes (el síntoma visible de "no se despliega el directo").
  const csp = logs.filter((e) => (e.text || '').includes('frame-ancestors'));
  ok('sin bloqueos frame-ancestors en el embed', csp.length === 0, csp.map((e) => e.text).join(' | ').slice(0, 300));

  ent.resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
