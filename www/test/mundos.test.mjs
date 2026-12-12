/**
 * Prueba de estructura del listado de mundos (cambio flatten-server-address-rows,
 * refinado por split-address-copy-graph-width).
 * Renderiza la portada y verifica lo que el visitante ve sin tocar nada:
 * todas las direcciones a la vez (IP y puerto por separado, con su botón de
 * copiado), un resumen de actividad por mundo, ningún badge sobre una IP
 * privada y el titular contando mundos.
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

// La fila ya no muestra `host:puerto`: la IP y el puerto van por separado.
const HOSTS = ['surv-java.example', 'surv-bedrock.example', 'crea-java.example', 'stallion-schools.tun.ply.gg'];
const PUERTOS = ['25565', '19132', '25565', '19132'];
const COMBINADOS = [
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
    ok('no quedan tabs ni paneles', !/role="tab"|role="tabpanel"|tab-radio/.test(html));
    ok('no hay radios de pestaña', !/name="servidor-tab"/.test(html));

    // 1.2 IP y puerto por separado: cada host visible una vez, cada puerto
    // visible en su fila y el string combinado `host:puerto` ausente.
    for (const [i, h] of HOSTS.entries()) {
      ok(`${h} visible en el HTML`, html.includes(h));
      const visibles = cuenta(`>${h}<`);
      ok(`${h} visible una sola vez`, visibles === 1, `veces: ${visibles}`);
      const puertos = cuenta(`>${PUERTOS[i]}<`);
      ok(`puerto ${PUERTOS[i]} visible en su fila`, puertos >= 1, `veces: ${puertos}`);
    }
    ok('25565 aparece en las dos filas Java', cuenta('>25565<') === 2, `veces: ${cuenta('>25565<')}`);
    ok('19132 aparece en las dos filas Bedrock', cuenta('>19132<') === 2, `veces: ${cuenta('>19132<')}`);
    for (const c of COMBINADOS) {
      ok(`no aparece el string combinado ${c}`, !html.includes(c));
    }
    ok('no hay segunda sección de direcciones', cuenta('<ul class="filas-server"') === 3, `ul de filas: ${cuenta('<ul class="filas-server"')}`);
    ok('cada fila etiqueta sus dos campos', cuenta('class="campo-nombre"') === 8, `etiquetas de campo: ${cuenta('class="campo-nombre"')}`);
    ok('el puerto nunca se esconde', !/display:\s*none[^}]*puerto/i.test(html));

    // 1.2 botones por campo: 8 (4 filas con host × 2 campos), nombre accesible
    // por botón y puerto siempre visible (incluido el de por defecto).
    ok('dos botones de copiado por fila con host', cuenta('data-copiar=') === 8, `botones: ${cuenta('data-copiar=')}`);
    ok('un botón de IP por fila', cuenta('aria-label="Copiar IP de ') === 4, `botones IP: ${cuenta('aria-label="Copiar IP de ')}`);
    ok('un botón de puerto por fila', cuenta('aria-label="Copiar puerto de ') === 4, `botones puerto: ${cuenta('aria-label="Copiar puerto de ')}`);
    ok('cada botón anuncia su campo', html.includes('aria-label="Copiar IP de Java"') && html.includes('aria-label="Copiar puerto de Bedrock"'));
    ok('cada botón trae su anuncio sr-only', cuenta('data-copiar-msg aria-live') === 8, `anuncios: ${cuenta('data-copiar-msg aria-live')}`);

    // 1.3 / 2.1 / 2.2 badges y actividad
    ok('un badge por dirección con host', cuenta('data-badge=') === 4, `badges: ${cuenta('data-badge=')}`);
    ok('la IP privada no afirma "Sin respuesta"', !/Reino Privado[\s\S]{0,400}?Sin respuesta/.test(html));
    ok('la IP privada se explica una vez en la intro', html.includes('Si tu fila dice IP por privado, esa dirección va por Discord.'));
    ok('un widget de actividad por mundo', cuenta('data-trafico=') === 3, `montajes: ${cuenta('data-trafico=')}`);
    ok('sin chips de texto visibles', !html.includes('class="etiqueta" data-badge'));
    ok('cuatro puntos de estado, uno por dirección', cuenta('punto-viva') === 4, `puntos: ${cuenta('punto-viva')}`);
    ok('el estado arranca como shell, no como veredicto', html.includes('>Cargando estado del mundo…<'), 'sin shell de espera en el punto');
    ok('el SSR no falla mundos con dirección', !/>Sin respuesta · pregunta en Discord</.test(html), 'veredicto prematuro en el SSR');
    ok('la descripción del mundo no llena la lista', !html.includes('El mundo principal.') && !html.includes('Solo por privado.'));
    ok('la fila privada es corta', html.includes('IP por privado en Discord.'));

    // 4.1 / 1.1 jerarquía y titular
    const h2 = (html.match(/id="titulo-servidores"[^>]*>([^<]+)</) ?? [])[1] ?? '';
    ok('el titular cuenta mundos, no filas', h2.trim() === 'Tenemos 3 mundos privados', h2.trim());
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
      const cuerpo = document.querySelector('.trafico-grafica-cuerpo');
      return {
        desborda,
        scrollWidth: document.documentElement.scrollWidth,
        ancho: window.innerWidth,
        chipMasAncho: Math.max(0, ...chips.map((c) => c.getBoundingClientRect().width)),
        chips: chips.length,
        chipsSeleccionables: chips.length > 0 && chips.every((c) => getComputedStyle(c).userSelect === 'all'),
        botonesChicos: btns.filter((b) => b.getBoundingClientRect().height < 44).length,
        botonesAngostos: btns.filter((b) => b.getBoundingClientRect().width < 44).length,
        graficaApilada: cuerpo ? getComputedStyle(cuerpo).flexDirection === 'column' : false,
        filas: document.querySelectorAll('.fila-server').length,
        widgetsEnFila: document.querySelectorAll('.fila-server [data-trafico]').length,
      };
    })()`);
    ok('sin scroll horizontal a 390px', !medida.desborda, `${medida.scrollWidth} vs ${medida.ancho}`);
    ok('la dirección más larga cabe en la fila', medida.chipMasAncho <= medida.ancho, `chip: ${medida.chipMasAncho}px`);
    ok('hay dos chips por fila (IP y puerto)', medida.chips === 8, `chips: ${medida.chips}`);
    ok('los chips se seleccionan a mano (user-select:all)', medida.chipsSeleccionables === true);
    ok('los 8 botones Copiar miden >= 44px', medida.botonesChicos === 0, `chicos: ${medida.botonesChicos}`);
    ok('el icono no se encoge (< 44px de ancho)', medida.botonesAngostos === 0, `angostos: ${medida.botonesAngostos}`);
    ok('la gráfica se apila a 390px', medida.graficaApilada === true);
    ok('las 5 filas están en el DOM (4 con host + 1 privada)', medida.filas === 5, `filas: ${medida.filas}`);
    ok('ningún widget dentro de una fila', medida.widgetsEnFila === 0);

    // 2.2 desktop: la gráfica llena el ancho del bloque del mundo (misma
    // medida que la fila de dirección del mismo bloque).
    await ent.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await new Promise((r) => setTimeout(r, 600));
    const anchos = await ent.ev(`(() => {
      const grupo = document.querySelector('.grupo');
      if (!grupo) return { grafica: 0, fila: 0 };
      const grafica = grupo.querySelector('.trafico-grafica');
      const fila = grupo.querySelector('.fila-server');
      return {
        grafica: grafica ? grafica.getBoundingClientRect().width : 0,
        fila: fila ? fila.getBoundingClientRect().width : 0,
      };
    })()`);
    ok(
      'la gráfica mide igual que la fila del mismo bloque',
      anchos.grafica > 0 && Math.abs(anchos.grafica - anchos.fila) <= 1,
      `gráfica: ${anchos.grafica}px, fila: ${anchos.fila}px`,
    );

    // 2.3 botón de solo icono: nombre accesible, confirmación sin reflow, 44px
    // (uno por campo: IP y puerto).
    const copia = await ent.ev(`(async () => {
      window.__copiados = [];
      window.__eventos = [];
      try { navigator.clipboard.writeText = async (t) => { window.__copiados.push(t); }; } catch {}
      try { document.execCommand = () => true; } catch {}
      window.umamiTrack = (nombre, datos) => { window.__eventos.push({ nombre, datos }); };
      const btns = [...document.querySelectorAll('.fila-server .btn-copiar')];
      const detalle = [];
      for (const btn of btns) {
        const antes = btn.getBoundingClientRect();
        const etiqueta = btn.getAttribute('aria-label') || '';
        const valor = btn.getAttribute('data-copiar') || '';
        const campo = btn.getAttribute('data-campo') || '';
        btn.click();
        await new Promise((r) => setTimeout(r, 120));
        const despues = btn.getBoundingClientRect();
        detalle.push({
          etiqueta,
          valor,
          campo,
          copiado: btn.getAttribute('data-copiado'),
          msg: ((btn.querySelector('[data-copiar-msg]') || {}).textContent || ''),
          ancho: despues.width,
          alto: despues.height,
          reflow: Math.abs(antes.width - despues.width) < 1 && Math.abs(antes.height - despues.height) < 1,
        });
      }
      return {
        detalle,
        copiados: window.__copiados,
        eventos: window.__eventos,
      };
    })()`);

    ok('hay un botón de copiado por campo y fila', copia.detalle.length === 8, `botones: ${copia.detalle.length}`);
    for (const d of copia.detalle) {
      ok(`${d.etiqueta}: solo icono con nombre accesible`, /Copiar/.test(d.etiqueta));
      ok(`${d.etiqueta}: el clic confirma sin reflow`, d.copiado === 'ok' && d.msg === '¡Copiado!' && d.reflow, JSON.stringify({ copiado: d.copiado, msg: d.msg, reflow: d.reflow }));
      ok(`${d.etiqueta}: el icono mide >= 44px`, d.ancho >= 44 && d.alto >= 44, `${d.ancho}x${d.alto}`);
    }
    // Copia por campo: la IP sin esquema ni puerto, el puerto solo el número.
    const ipVals = copia.detalle.filter((d) => d.campo === 'ip').map((d) => d.valor);
    const puertoVals = copia.detalle.filter((d) => d.campo === 'puerto').map((d) => d.valor);
    ok('el botón de IP copia el host sin esquema ni puerto', ipVals.length === 4 && ipVals.every((v) => !v.includes(':') && !v.includes('/')), ipVals.join(' | '));
    ok('el botón de puerto copia solo el número', puertoVals.length === 4 && puertoVals.every((v) => /^\d+$/.test(v)), puertoVals.join(' | '));
    ok('cada botón copió su propio valor', copia.copiados.length === 8 && copia.detalle.every((d, i) => copia.copiados[i] === d.valor), JSON.stringify(copia.copiados));
    // Analítica: `server-copiar` con el campo copiado y sin valores de red.
    ok('un evento server-copiar por clic', copia.eventos.length === 8 && copia.eventos.every((e) => e.nombre === 'server-copiar'), JSON.stringify(copia.eventos.map((e) => e.nombre)));
    const campos = copia.eventos.map((e) => e.datos && e.datos.campo);
    ok('el evento lleva el campo copiado', campos.filter((c) => c === 'ip').length === 4 && campos.filter((c) => c === 'puerto').length === 4, JSON.stringify(campos));
    const datos = copia.eventos.map((e) => e.datos);
    const valores = datos.flatMap((d) => Object.values(d || {}).map((v) => String(v)));
    ok('el evento no manda la dirección', !valores.some((v) => v.includes(':')) && !HOSTS.some((h) => valores.includes(h)), JSON.stringify(datos));
    ok('el evento no manda el puerto', !valores.some((v) => /^\d+$/.test(v)), JSON.stringify(datos));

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
    ok('la nota manda a copiar la IP y el puerto', /IP/.test(seccion.nota) && /puerto/i.test(seccion.nota), seccion.nota.slice(0, 160));
    ok('la nota ya no manda a copiar la dirección entera', !/Copia la dirección/.test(seccion.nota), seccion.nota.slice(0, 160));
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
