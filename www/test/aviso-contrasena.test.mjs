/**
 * Prueba del aviso de contraseña visible (cambio add-password-visibility-warning).
 *
 * Lee el HTML servido de `/` (sin ejecutar JS, como lo ve quien llega sin scripts)
 * y verifica lo que exige specs/www-login-guidance/spec.md:
 *   - el aviso vive dentro del paso donde se teclea la contraseña, en los dos caminos;
 *   - la misma línea corta sale en la nota de conexión y en las dos respuestas de la FAQ;
 *   - las tres apariciones son literalmente el string del módulo (cero drift);
 *   - ningún claim vetado y toda mención de "ocult*" va en oración negada;
 *   - a 390px el aviso se lee completo y no añade foco ni scroll horizontal.
 *
 * Uso:
 *   node test/aviso-contrasena.test.mjs        # compila, levanta preview, navega
 *   UI_SKIP_BUILD=1 node test/aviso-contrasena.test.mjs   # reutiliza el build
 *   E2E_BASE_URL=https://mc.chrislabs.net/ node test/aviso-contrasena.test.mjs  # prod (solo lectura)
 */
import { abrir, cerrar } from './fixtures.mjs';
import { AVISO_CONTRASENA_VISIBLE, AVISO_CORTO, CLAUSULA_CAMINOS } from '../src/lib/avisos.ts';

// Afirmaciones que el copy NUNCA puede hacer (requisito "Riesgo descrito como
// exposición de la pantalla": ni campo oculto/cifrado, ni opción del server, ni mods).
const VETADAS = [
  'nadie puede verla',
  'pide que la ocultemos',
  'quedará oculta',
  'se oculta al escribir',
  'campo seguro',
  'cifran tu contraseña',
  'encripta tu contraseña',
  'instala un mod',
  'plugin que oculta',
];

const cuenta = (s, ago) => (s.split(ago).length - 1);
const quitarTags = (s) => s.replace(/<[^>]*>/g, ' ');

let ent = null;
try {
  ent = await abrir('aviso-contrasena');
  const { ok, resumen, fallos } = ent;

  // HTML del servidor: lo que ve quien no ejecuta JavaScript.
  const html = await fetch(ent.URL_PAGINA).then((r) => r.text());
  const inicio = html.indexOf('id="p4"');
  const paso = inicio >= 0 ? html.slice(inicio, html.indexOf('id="faq"', inicio)) : '';
  const nota = (html.match(/id="entrada-rapida"[\s\S]*?<\/p>/) ?? [''])[0];
  const detalles = html.match(/<details[\s\S]*?<\/details>/g) ?? [];
  // El `<details>` opcional de la sección donar (compress-donar-section) es legítimo
  // y no es de la FAQ: se excluye para que el conteo siga blindando la FAQ sola.
  const dDonar = html.indexOf('id="donar"');
  const dDiscord = html.indexOf('id="discord"', dDonar);
  const detallesDonar = dDonar >= 0 && dDiscord > dDonar
    ? (html.slice(dDonar, dDiscord).match(/<details[\s\S]*?<\/details>/g) ?? []).length
    : 0;
  const faqLogin = detalles.find((d) => d.includes('Entro y no me puedo mover')) ?? '';
  const faqOlvido = detalles.find((d) => d.includes('Olvidé mi contraseña')) ?? '';

  // Requisito "Aviso de texto visible en el paso de la contraseña"
  ok('el aviso largo está dentro del paso 4', paso.includes(AVISO_CONTRASENA_VISIBLE));
  ok('el aviso no requiere interacción (sin details/dialogo)',
    /<p class="aviso"/.test(paso) && !/<p class="aviso"[\s\S]{0,80}?<details/.test(paso));
  const caminos = paso.split('<div class="camino"').slice(1);
  ok('el paso tiene los dos caminos', caminos.length === 2, `caminos: ${caminos.length}`);
  ok('4A (ventana) avisa que se ve', (caminos[0] ?? '').includes(CLAUSULA_CAMINOS));
  ok('4B (chat) avisa que se ve', (caminos[1] ?? '').includes(CLAUSULA_CAMINOS));
  ok('la cláusula sale también en el intro del paso', cuenta(paso, CLAUSULA_CAMINOS) >= 3,
    `apariciones en el paso: ${cuenta(paso, CLAUSULA_CAMINOS)}`);
  ok('la captura describe el texto plano', /alt="[^"]*texto plano[^"]*"/.test(paso));
  ok('los dos avisos del paso van separados', cuenta(paso, 'class="aviso"') === 2,
    `avisos: ${cuenta(paso, 'class="aviso"')}`);
  ok('el aviso nuevo va antes del de "olvidé"'.trim(),
    paso.indexOf('Ojo con la pantalla') >= 0 &&
    paso.indexOf('Ojo con la pantalla') < paso.indexOf('Ponte trucha con tu contraseña'));

  // Requisito "Versión corta en los otros puntos del comando"
  ok('la nota de conexión trae la línea corta', nota.includes(AVISO_CORTO));
  ok('la FAQ del login trae la línea corta', faqLogin.includes(AVISO_CORTO));
  ok('la FAQ de contraseña olvidada trae la línea corta', faqOlvido.includes(AVISO_CORTO));
  ok('la línea corta aparece 3 veces y ninguna reescrita', cuenta(html, AVISO_CORTO) === 3,
    `apariciones: ${cuenta(html, AVISO_CORTO)}`);
  ok('no se abrió un details nuevo en la FAQ', detalles.length - detallesDonar === 6, `details: ${detalles.length - detallesDonar} (sin el opcional de donar)`);

  // Requisito "Riesgo descrito como exposición de la pantalla"
  const texto = quitarTags(html).toLowerCase();
  const presentes = VETADAS.filter((v) => texto.includes(v.toLowerCase()));
  ok('sin claims vetados en la portada', presentes.length === 0, presentes.join(' | '));
  const frases = quitarTags(html).split(/(?<=[.!?])\s+/);
  const ocultNoNegadas = frases.filter((f) => /ocult/i.test(f) && !/\bno\b/.test(f));
  ok('toda mención de ocult* va en oración negada', ocultNoNegadas.length === 0,
    ocultNoNegadas.map((f) => f.slice(0, 70)).join(' | '));
  const mencionesOcult = frases.filter((f) => /ocult/i.test(f)).length;
  ok('el aviso sí habla del tema (no se quedó vacío)', mencionesOcult >= 3, `frases: ${mencionesOcult}`);

  // Requisito "Aviso con el estilo y tono existentes" (tuteo, sin trato formal)
  const copia = [AVISO_CONTRASENA_VISIBLE, AVISO_CORTO, CLAUSULA_CAMINOS].join(' ');
  ok('el copy usa tuteo, sin trato formal', !/usted|deberá|se recomienda|Estimado/i.test(copia));
  ok('el copy no grita (sin palabras en mayúsculas de alarma)',
    (AVISO_CONTRASENA_VISIBLE.match(/\b[A-ZÁÉÍÓÚÑ]{4,}\b/g) ?? []).length === 0);

  // Requisito "Copy que aplica a Java, Bedrock y móvil": una sola redacción
  ok('el aviso nombra Bedrock junto a Java', /Bedrock/.test(AVISO_CONTRASENA_VISIBLE));
  ok('no hay dos versiones por edición (mismo string en los 3 puntos)',
    cuenta(html, AVISO_CORTO) === 3 && cuenta(html, 'Ojo: la contraseña') === 3);

  // Tarea 4.3: 390px, foco y sin scroll horizontal
  await ent.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
  await new Promise((r) => setTimeout(r, 800));
  const busca = JSON.stringify(AVISO_CONTRASENA_VISIBLE.slice(0, 24));
  const medida = await ent.ev(`(() => {
    const avisos = [...document.querySelectorAll('.aviso')];
    const aviso = avisos.find((p) => p.textContent.includes(${busca}));
    const nota = document.querySelector('.nota-conexion');
    const rect = aviso ? aviso.getBoundingClientRect() : null;
    return {
      hayAviso: !!aviso,
      desborda: document.documentElement.scrollWidth > window.innerWidth + 1,
      scrollWidth: document.documentElement.scrollWidth,
      ancho: window.innerWidth,
      fueraDerecha: rect ? rect.right > window.innerWidth + 1 : true,
      recortado: aviso ? aviso.scrollHeight > aviso.clientHeight + 2 : true,
      caracteres: aviso ? aviso.textContent.trim().length : 0,
      enfocables: aviso ? aviso.querySelectorAll('a[href],button,[tabindex]:not([tabindex="-1"]),input').length : -1,
      notaVive: nota ? nota.getBoundingClientRect().height > 0 : false,
      notaAncho: nota ? nota.getBoundingClientRect().right : 0,
    };
  })()`);
  ok('el aviso existe en el DOM a 390px', medida.hayAviso);
  ok('el aviso se lee completo (sin recorte) a 390px', !medida.recortado && medida.caracteres > 150,
    `${medida.caracteres} caracteres`);
  ok('el aviso no se sale del viewport', !medida.fueraDerecha);
  ok('sin scroll horizontal a 390px', !medida.desborda, `${medida.scrollWidth} vs ${medida.ancho}`);
  ok('el aviso no añade elementos focusables', medida.enfocables === 0, `focusables: ${medida.enfocables}`);
  ok('la nota de conexión sigue visible con la línea añadida', medida.notaVive && medida.notaAncho <= medida.ancho + 1);

  const ruido = fallos.filter((f) => /aviso|contrase|entrada-rapida|nota-conexion/i.test(String(f)));
  ok('sin errores de JS relacionados con el aviso', ruido.length === 0, ruido.join(' | ').slice(0, 200));

  resumen();
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
} finally {
  await cerrar();
}
