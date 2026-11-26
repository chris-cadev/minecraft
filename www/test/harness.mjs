/**
 * Arnés compartido de pruebas de UI en un navegador real (Chromium + CDP,
 * sin dependencias de npm). Extraído de `lightbox.test.mjs` para que cada
 * suite aporte solo sus comprobaciones y no repita el mismo cableado.
 *
 * Compila el sitio, levanta `astro preview` si hace falta, abre Chromium con
 * depuración y expone:
 *
 *   ent.ev(expresion)          evalúa en la página y devuelve el valor
 *   ent.clic(x, y)             clic real por coordenadas (nunca .click())
 *   ent.tecla(key, code, vk)   pulsación real de tecla
 *   ent.send(metodo, params)   comando CDP crudo
 *   ent.ok(nombre, cond, det)  registra una comprobación
 *   ent.fallos                 excepciones de consola vistas hasta el momento
 *   ent.resumen()              imprime PASS/FAIL y fija process.exitCode
 *   ent.cerrar()               cierra navegador, perfil y servidor preview
 *
 * Uso en cada suite:
 *
 *   let ent = null;
 *   try {
 *     ent = await abrir('lightbox');
 *     const { ev, clic, ok } = ent;
 *     ...
 *     ent.resumen();
 *   } catch (e) {
 *     console.error('ERROR:', e.message);
 *     process.exitCode = 1;
 *   } finally {
 *     await cerrar();
 *   }
 *
 * `UI_SKIP_BUILD=1` salta la compilación: la usa `npm run test:ui` para no
 * reconstruir el sitio entre suites encadenadas en el mismo proceso.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const www = fileURLToPath(new URL('..', import.meta.url));
const PUERTO = Number(process.env.UI_PORT || 4399);
const URL_PAGINA = `http://localhost:${PUERTO}/`;
const NAVEGADOR = process.env.CHROME_NODE || 'chromium';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export { URL_PAGINA };

/** Recursos vivos del arnés. Se rellena en `abrir` y se libera en `cerrar`. */
let rec = null;

/** Idempotente: sirve tanto para el fallo a mitad de `abrir` como para el finally. */
export async function cerrar() {
  if (!rec || rec.cerrado) return;
  rec.cerrado = true;
  try { rec.ws?.close(); } catch { /* noop */ }
  try { rec.chromium?.kill('SIGKILL'); } catch { /* noop */ }
  try { if (rec.perfil) rmSync(rec.perfil, { recursive: true, force: true }); } catch { /* noop */ }
  // `astro preview` lanza su servidor en otro grupo de procesos: además de matar
  // el árbol que arrancamos, se libera el puerto por si acaso (solo lo usamos
  // si el puerto estaba libre al empezar, es decir, el proceso es nuestro).
  if (rec.preview) {
    try { process.kill(-rec.preview.pid, 'SIGTERM'); } catch { /* noop */ }
    try {
      const salidas = execFileSync('ss', ['-ltnpH', `sport = :${PUERTO}`], { encoding: 'utf8' });
      for (const m of salidas.matchAll(/pid=(\d+)/g)) {
        try { process.kill(Number(m[1]), 'SIGTERM'); } catch { /* ya murió */ }
      }
    } catch { /* sin ss o sin permisos: el group kill basta */ }
  }
}

/**
 * Compila, sirve y abre el navegador. Devuelve el entorno de la prueba o
 * lanza; en caso de lanzar, libera lo que haya llegado a arrancar.
 */
export async function abrir(nombre) {
  if (rec && !rec.cerrado) throw new Error('el arnés ya está abierto');
  rec = {
    cerrado: false, ws: null, chromium: null, perfil: null, preview: null,
    comprobaciones: [], fallos: [],
  };

  try {
    // 1. Sitio compilado con el código actual (un dist viejo da falsos resultados).
    if (!process.env.UI_SKIP_BUILD) {
      console.log('▸ npm run build');
      try {
        execFileSync('npm', ['run', 'build'], { cwd: www, stdio: 'pipe' });
      } catch (e) {
        console.error(e.stdout?.toString() || '', e.stderr?.toString() || '');
        throw new Error('La compilación falló');
      }
    }

    // 2. Servidor de vista previo (reutiliza uno si ya está levantado).
    const yaLevanta = await fetch(URL_PAGINA).then((r) => r.ok).catch(() => false);
    if (!yaLevanta) {
      rec.preview = spawn('npm', ['run', 'preview', '--', '--port', String(PUERTO)], { cwd: www, stdio: 'ignore', detached: true });
      let listo = false;
      for (let i = 0; i < 80 && !listo; i++) {
        await sleep(250);
        listo = await fetch(URL_PAGINA).then((r) => r.ok).catch(() => false);
      }
      if (!listo) throw new Error(`No arrancó la vista previo en ${URL_PAGINA}`);
    }

    // 3. Navegador con depuración.
    rec.perfil = mkdtempSync(join(tmpdir(), `${nombre}-chrome-`));
    rec.chromium = spawn(NAVEGADOR, [
      '--headless=new', '--remote-debugging-port=9333', '--no-sandbox', '--disable-gpu',
      `--user-data-dir=${rec.perfil}`, '--window-size=1280,800', 'about:blank',
    ], { stdio: 'ignore' });

    let objetivo = null;
    for (let i = 0; i < 60 && !objetivo; i++) {
      await sleep(250);
      try {
        const lista = await fetch('http://127.0.0.1:9333/json/list').then((r) => r.json());
        objetivo = lista.find((t) => t.type === 'page');
      } catch { /* aún no levanta */ }
    }
    if (!objetivo) throw new Error('Chromium no expuso la depuración (¿chromium instalado?)');

    rec.ws = new WebSocket(objetivo.webSocketDebuggerUrl);
    await new Promise((res, rej) => { rec.ws.onopen = res; rec.ws.onerror = () => rej(new Error('No se pudo hablar con Chromium')); });

    let id = 0;
    const pendientes = new Map();
    rec.ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.method === 'Runtime.exceptionThrown') {
        rec.fallos.push(m.params.exceptionDetails?.exception?.description ?? JSON.stringify(m.params));
      }
      if (m.id && pendientes.has(m.id)) {
        const { res, rej } = pendientes.get(m.id);
        pendientes.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      }
    };

    const send = (method, params = {}) => new Promise((res, rej) => {
      const i = ++id;
      pendientes.set(i, { res, rej });
      rec.ws.send(JSON.stringify({ id: i, method, params }));
    });
    const ev = async (expresion) => {
      const r = await send('Runtime.evaluate', { expression: expresion, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error('evaluate falló: ' + JSON.stringify(r.exceptionDetails));
      return r.result.value;
    };
    const clic = async (x, y) => {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    };
    const tecla = async (key, code, vk) => {
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    };
    const ok = (n, condicion, detalle = '') => rec.comprobaciones.push({ nombre: n, pass: !!condicion, detalle });
    const resumen = () => {
      let fallosPrueba = 0;
      for (const c of rec.comprobaciones) {
        console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.nombre}${c.detalle && !c.pass ? ' → ' + c.detalle : ''}`);
        if (!c.pass) fallosPrueba++;
      }
      console.log(`\n${rec.comprobaciones.length - fallosPrueba}/${rec.comprobaciones.length} comprobaciones correctas`);
      if (fallosPrueba > 0) process.exitCode = 1;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: URL_PAGINA });
    await sleep(2500);

    return { send, ev, clic, tecla, ok, resumen, fallos: rec.fallos, cerrar, URL_PAGINA };
  } catch (e) {
    await cerrar();
    throw e;
  }
}
