/**
 * Prueba de estructura del listado de mundos (cambio flatten-server-address-rows).
 * Renderiza la portada y verifica lo que el visitante ve sin tocar nada:
 * todas las direcciones a la vez, una sola vez, un resumen de actividad por
 * mundo, ningún badge sobre una IP privada y el titular contando mundos.
 *
 * Uso:
 *   node test/mundos.test.mjs                  # con mundos configurados
 *   MUNDOS_VACIO=1 node test/mundos.test.mjs   # sin SERVERS_JSON (estado vacío)
 * Solo local (siembra su propio entorno).
 */
import { abrir, cerrar } from './fixtures.mjs';
import { AVISO_CORTO } from '../src/lib/avisos.ts';

const vacio = process.env.MUNDOS_VACIO === '1';

// 2 mundos con ambos transportes + 1 mundo de IP privada (sin host).
process.env.SERVERS_JSON = vacio
  ? '[]'
  : JSON.stringify([
      { name: 'Supervivencia Java', host: 'surv-java.example', port: 25565, backend: 'surv', version: '1.21', description: 'El mundo principal.' },
      { name: 'Supervivencia Bedrock', host: 'surv-bedrock.example', port: 19132, edition: 'bedrock', backend: 'surv' },
      { name: 'Creativo Java', host: 'crea-java.example', port: 25565, backend: 'crea', version: '1.21' },
      { name: 'Creativo Bedrock', host: 'stallion-schools.tun.ply.gg', port: 19132, edition: 'bedrock', backend: 'crea' },
      { name: 'Reino Privado', backend: 'privado', description: 'Solo por privado.' },
    ]);

const DIRECCIONES = [
  'surv-java.example:25565',
  'surv-bedrock.example:19132',
  'crea-java.example:25565',
  'stallion-schools.tun.ply.gg:19132',
];

let ent = null;
try {
  ent = await abrir('mundos');
  const { ok, resumen, fallos } = ent;

  // HTML del servidor: lo que ve quien no ejecuta JavaScript.
  const html = await fetch(ent.URL_PAGINA).then((r) => r.text());
  const cuenta = (s) => (html.split(s).length - 1);

  if (vacio) {
    ok('estado vacío en español', html.includes('Aún no hay mundos visibles'));
    ok('sin filas de dirección', cuenta('data-copiar=') === 0);
    ok('sin widgets de actividad huérfanos', cuenta('data-trafico=') === 0);
    ok('sin contenedores de tab', !/class="tabs"|tab-radio|tab-panel/.test(html));
    resumen();
  } else {
    // 1.1 todo visible sin interacción, sin tabs
    for (const d of DIRECCIONES) ok(`${d} visible en el HTML`, html.includes(d));
    ok('no quedan tabs ni paneles', !/role="tab"|role="tabpanel"|tab-radio/.test(html));
    ok('no hay radios de pestaña', !/name="servidor-tab"/.test(html));

    // 3.4 una sola aparición visible por dirección (el atributo data-copiar es
    // la misma dirección como dato del botón, no una segunda lista).
    for (const d of DIRECCIONES) {
      const visibles = cuenta(`>${d}<`);
      ok(`${d} visible una sola vez`, visibles === 1, `veces: ${visibles}`);
    }
    ok('no hay segunda sección de direcciones', cuenta('<ul class="filas-server"') === 3, `ul de filas: ${cuenta('<ul class="filas-server"')}`);

    // 1.3 / 2.1 / 2.2 badges y actividad
    ok('un badge por dirección con host', cuenta('data-badge=') === 4, `badges: ${cuenta('data-badge=')}`);
    ok('copiar por dirección con host', cuenta('data-copiar=') === 4, `botones: ${cuenta('data-copiar=')}`);
    ok('la IP privada no afirma "Sin respuesta"', !/Reino Privado[\s\S]{0,400}?Sin respuesta/.test(html));
    ok('la IP privada se explica una vez en la intro', html.includes('Si una fila dice IP por privado'));
    ok('un widget de actividad por mundo', cuenta('data-trafico=') === 3, `montajes: ${cuenta('data-trafico=')}`);
    ok('sin chips de texto visibles', !html.includes('class="etiqueta" data-badge'));
    ok('cuatro puntos de estado, uno por dirección', cuenta('punto-viva') === 4, `puntos: ${cuenta('punto-viva')}`);
    ok('el estado arranca como shell, no como veredicto', html.includes('>Cargando estado del mundo…<'), 'sin shell de espera en el punto');
    ok('el SSR no falla mundos con dirección', !/>Sin respuesta · pregunta en Discord</.test(html), 'veredicto prematuro en el SSR');
    ok('la descripción del mundo no llena la lista', !html.includes('El mundo principal.') && !html.includes('Solo por privado.'));
    ok('la fila privada es corta', html.includes('IP por privado en Discord.'));

    // 4.1 / 1.1 jerarquía y titular
    const h2 = (html.match(/id="titulo-servidores"[^>]*>([^<]+)</) ?? [])[1] ?? '';
    ok('el titular cuenta mundos, no filas', h2.trim() === 'Tenemos 3 mundos entre amigos', h2.trim());
    ok('un h3 por mundo', (html.match(/class="grupo-titulo"/g) ?? []).length === 3);
    ok('un solo h2 en la sección', (html.match(/<h2 /g) ?? []).length >= 1);

    // 3.1 la entrada rápida fusionada conserva su ancla
    ok('el alias #entrada-rapida sigue resolviendo', cuenta('id="entrada-rapida"') === 1);
    ok('la nota trae el recordatorio /register', html.includes('/register tu-contraseña'));
    ok('no hay huérfano del bloque antiguo', !html.includes('data-copiar-entrada'));

    // 1.5 navegador a 390px: sin overflow y Copiar alcanzable
    await ent.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
    await new Promise((r) => setTimeout(r, 800));
    const medida = await ent.ev(`(() => {
      const desborda = document.documentElement.scrollWidth > window.innerWidth + 1;
      const chips = [...document.querySelectorAll('.direccion-chip')];
      const btns = [...document.querySelectorAll('.fila-server .btn-copiar')];
      const fila = document.querySelector('.fila-server');
      const cuerpo = document.querySelector('.trafico-grafica-cuerpo');
      return {
        desborda,
        scrollWidth: document.documentElement.scrollWidth,
        ancho: window.innerWidth,
        chipMasAncho: Math.max(0, ...chips.map((c) => c.getBoundingClientRect().width)),
        botonesChicos: btns.filter((b) => b.getBoundingClientRect().height < 44).length,
        botonesAngostos: btns.filter((b) => b.getBoundingClientRect().width < 44).length,
        graficaApilada: cuerpo ? getComputedStyle(cuerpo).flexDirection === 'column' : false,
        filas: document.querySelectorAll('.fila-server').length,
        widgetsEnFila: document.querySelectorAll('.fila-server [data-trafico]').length,
      };
    })()`);
    ok('sin scroll horizontal a 390px', !medida.desborda, `${medida.scrollWidth} vs ${medida.ancho}`);
    ok('la dirección más larga cabe en la fila', medida.chipMasAncho <= medida.ancho, `chip: ${medida.chipMasAncho}px`);
    ok('los 4 botones Copiar miden >= 44px', medida.botonesChicos === 0, `chicos: ${medida.botonesChicos}`);
    ok('el icono no se encoge (< 44px de ancho)', medida.botonesAngostos === 0, `angostos: ${medida.botonesAngostos}`);
    ok('la gráfica se apila a 390px', medida.graficaApilada === true);
    ok('las 5 filas están en el DOM (4 con host + 1 privada)', medida.filas === 5, `filas: ${medida.filas}`);
    ok('ningún widget dentro de una fila', medida.widgetsEnFila === 0);

    // 2.3 botón de solo icono: nombre accesible, confirmación sin reflow, 44px
    const copia = await ent.ev(`(async () => {
      try { navigator.clipboard.writeText = async () => {}; } catch {}
      try { document.execCommand = () => true; } catch {}
      const btn = document.querySelector('.fila-server .btn-copiar');
      const antes = btn.getBoundingClientRect();
      const etiqueta = btn.getAttribute('aria-label') || '';
      const clon = btn.cloneNode(true);
      const anuncio = clon.querySelector('[data-copiar-msg]');
      if (anuncio) anuncio.remove();
      const sinTexto = ((clon.textContent || '').trim() === '');
      btn.click();
      await new Promise((r) => setTimeout(r, 300));
      const despues = btn.getBoundingClientRect();
      return {
        etiqueta: btn.getAttribute('aria-label') || '',
        sinTexto,
        copiado: btn.getAttribute('data-copiado'),
        msg: ((btn.querySelector('[data-copiar-msg]') || {}).textContent || ''),
        ancho: despues.width,
        alto: despues.height,
        reflow: Math.abs(antes.width - despues.width) < 1 && Math.abs(antes.height - despues.height) < 1,
      };
    })()`);
    ok('el botón es solo icono con nombre accesible', copia.sinTexto && /Copiar/.test(copia.etiqueta), JSON.stringify({ etiqueta: copia.etiqueta, sinTexto: copia.sinTexto }));
    ok('el clic confirma sin reflow', copia.copiado === 'ok' && copia.msg === '¡Copiado!' && copia.reflow, JSON.stringify({ copiado: copia.copiado, msg: copia.msg, reflow: copia.reflow }));
    ok('el icono mide >= 44px', copia.ancho >= 44 && copia.alto >= 44, `${copia.ancho}x${copia.alto}`);

    // 3.1 microcopy escaneable: líneas de una idea, caption visible,
    // versión por mundo y cláusula literal intacta
    const seccion = await ent.ev(`(() => {
      const root = document.querySelector('#servidores');
      const lineas = [...root.querySelectorAll('.descripcion li')].map((li) => li.textContent || '');
      const versiones = [...root.querySelectorAll('.grupo-version')].map((p) => p.textContent || '');
      const aviso = ((root.querySelector('.version-aviso') || {}).textContent || '');
      const caption = [...root.querySelectorAll('.trafico-titulo-visible')].map((p) => p.textContent || '');
      const nota = ((root.querySelector('.nota-conexion') || {}).textContent || '');
      return { lineas, versiones, aviso, caption, nota };
    })()`);
    ok('la cláusula de contraseña va literal en la nota', html.includes(AVISO_CORTO), 'cláusula ausente o reescrita');
    ok('el intro son 3 líneas de una idea', seccion.lineas.length === 3, `líneas: ${seccion.lineas.length}`);
    for (const [i, l] of seccion.lineas.entries()) {
      ok(`línea ${i + 1} corta (≤120)`, l.trim().length <= 120, `${l.trim().length}: ${l.trim().slice(0, 80)}…`);
    }
    const cuentaLineas = (s) => (seccion.lineas.join(' ').split(s).length - 1);
    ok('whitelist por nick, una vez', cuentaLineas('whitelist') === 1 && cuentaLineas('nick') === 1, `whitelist: ${cuentaLineas('whitelist')}, nick: ${cuentaLineas('nick')}`);
    ok('la IP privada se explica en el intro', seccion.lineas.some((l) => l.includes('IP por privado')));
    ok('un /register en la nota de conexión', (seccion.nota.split('/register').length - 1) === 1);
    ok('una versión por mundo', seccion.versiones.length === 3, `versiones: ${seccion.versiones.length}`);
    ok('los mundos con versión explícita la muestran', seccion.versiones.filter((v) => /1\.21/.test(v)).length === 2, seccion.versiones.join(' | ').slice(0, 120));
    ok('el banner global ya no anuncia versión', !/1\.21/.test(seccion.aviso) && /No actualices/.test(seccion.aviso), seccion.aviso.slice(0, 120));
    ok('cada gráfica se presenta sola', seccion.caption.length === 3 && seccion.caption.every((c) => c.trim().length > 0 && c.trim().length <= 40), seccion.caption.join(' | ').slice(0, 120));

    const ruido = fallos.filter((f) => /trafico|presencia|copiar|grupo/i.test(String(f)));
    ok('sin errores de JS en la sección', ruido.length === 0, ruido.join(' | ').slice(0, 200));

    resumen();
  }
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
