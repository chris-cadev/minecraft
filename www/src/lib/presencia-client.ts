// Cliente del componente Trafico (cambio add-presence-traffic-indicator).
// Un solo bucle por página para todos los montajes: Astro ya deduplica el
// script del componente, y cada `[data-trafico]` pinta su propia unidad desde
// la misma respuesta. Sin dependencias y sin nada de identidad en el camino.

export interface TextosCompartidos {
  nivel: Record<string, string>;
  estado: Record<string, string>;
}

export interface PuntoVista {
  hora: number;
  media: number | null;
  coverage: number;
  p50: number | null;
  p75: number | null;
}

export interface ModeloVista {
  estado: string;
  nivel: string | null;
  adentro: number | null;
  capacidad: number | null;
  edadMs: number | null;
  conConteo?: boolean;
  bandaTexto?: string;
  curva?: PuntoVista[];
  traficoHoyHoras?: number;
  ahora?: { dia: number; hora: number };
}

export interface RespuestaPresencia {
  ahora?: number;
  intervaloMs?: number;
  textos?: TextosCompartidos;
  flota?: ModeloVista;
  grupos?: (ModeloVista & { unidad: string })[];
  error?: string;
}

export interface Monto {
  raiz: Element;
  unidad: string;
  estado: Element | null;
  nivel: Element | null;
  edad: Element | null;
  banda: Element | null;
  adentro: Element | null;
  capacidad: Element | null;
  resumen: Element | null;
  puntos: Element[];
  ahora: Element | null;
}

const POR_UNIDAD = 'data-trafico';

/** Todos los montajes de la página (N por página, un solo bucle). */
export function descubrirMontos(doc: Document): Monto[] {
  const montos: Monto[] = [];
  doc.querySelectorAll(`[${POR_UNIDAD}]`).forEach((raiz) => {
    const unidad = raiz.getAttribute(POR_UNIDAD) || '__flota__';
    montos.push({
      raiz,
      unidad,
      estado: raiz.querySelector('[data-trafico-estado]'),
      nivel: raiz.querySelector('[data-trafico-nivel]'),
      edad: raiz.querySelector('[data-trafico-edad]'),
      banda: raiz.querySelector('[data-trafico-banda]'),
      adentro: raiz.querySelector('[data-trafico-adentro]'),
      capacidad: raiz.querySelector('[data-trafico-capacidad]'),
      resumen: raiz.querySelector('[data-trafico-resumen]'),
      puntos: [...raiz.querySelectorAll('[data-trafico-punto]')],
      ahora: raiz.querySelector('[data-trafico-ahora]'),
    });
  });
  return montos;
}

export function edadTexto(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return '';
  if (ms < 45_000) return 'ahora mismo';
  if (ms < 90_000) return 'hace 1 min';
  if (ms < 60 * 60_000) return `hace ${Math.round(ms / 60_000)} min`;
  return `hace ${Math.round(ms / 3_600_000)} h`;
}

/**
 * Geometría de la barra de una hora. Pura (números de entrada, números de
 * salida) para poder probarla sin DOM: `null` = hueco, y un hueco jamás se
 * dibuja como cero.
 */
export function barraHora(
  p: PuntoVista | undefined,
  alto: number,
  escala: number,
): { y: number; alto: number; confiable: boolean } {
  if (!p) return { y: alto, alto: 0, confiable: false };
  const confiable = Number(p.coverage) >= 0.6 && p.media !== null;
  if (!confiable) return { y: alto, alto: 0, confiable: false };
  const h = Math.min(alto, Math.max(2, Number(p.media) * escala));
  return { y: Number((alto - h).toFixed(2)), alto: Number(h.toFixed(2)), confiable: true };
}

/** Devuelve el modelo que le toca a un montaje (o undefined si no vino). */
export function modeloPara(
  unidad: string,
  datos: RespuestaPresencia,
): (ModeloVista & { unidad?: string }) | undefined {
  if (unidad === '__flota__') return datos.flota;
  return (datos.grupos ?? []).find((g) => g.unidad === unidad);
}

// --- Persistencia (cambio fix-www-ttfb-cache-poller) ------------------------
// Lo ya pintado se conserva: un solo tick fallido (sin-respuesta, sin-datos o
// respuesta sin ese grupo) no tumba el badge a "Cargando…" ni a "Sin
// respuesta". La caída persistente (segundo fallo seguido) sí se muestra.
// `bueno` = el modelo trae conteo real (ok/vacio/stale con número).
type Pintado = { modelo: ModeloVista; fallos: number };

const ultimoPintado = new Map<string, Pintado>();

function esBueno(m: ModeloVista | undefined): m is ModeloVista {
  return (
    !!m &&
    (m.estado === 'ok' || m.estado === 'vacio' || m.estado === 'stale') &&
    typeof m.adentro === 'number'
  );
}

/**
 * Modelo efectivo para pintar: el nuevo si trae datos, el anterior
 * conservado (con la edad del tick actual) si este es el primer fallo
 * seguido, o el nuevo tal cual si el fallo persiste o nunca hubo datos.
 */
export function modeloEfectivo(
  unidad: string,
  modelo: ModeloVista | undefined,
): { modelo: ModeloVista | undefined; conservado: boolean } {
  const previo = ultimoPintado.get(unidad);
  if (esBueno(modelo)) {
    ultimoPintado.set(unidad, { modelo, fallos: 0 });
    return { modelo, conservado: false };
  }
  if (previo && previo.fallos === 0 && esBueno(previo.modelo)) {
    const fusion = { ...previo.modelo, edadMs: modelo?.edadMs ?? previo.modelo.edadMs };
    ultimoPintado.set(unidad, { modelo: fusion, fallos: 1 });
    return { modelo: fusion, conservado: true };
  }
  const fallos = (previo?.fallos ?? 0) + 1;
  if (modelo) ultimoPintado.set(unidad, { modelo, fallos });
  else ultimoPintado.set(unidad, { modelo: { estado: 'sin-datos' } as ModeloVista, fallos });
  return { modelo, conservado: false };
}

/** Solo para tests: limpia la memoria de lo pintado entre casos. */
export function reiniciarPersistencia(): void {
  ultimoPintado.clear();
}

/** Traduce el modelo a texto/atributos visibles. */
export function aplicarMonto(
  m: Monto,
  datos: RespuestaPresencia,
  modelo: ModeloVista | undefined,
): void {
  const efectivo = modeloEfectivo(m.unidad, modelo);
  // Primer fallo seguido con datos previos: el DOM ya muestra lo bueno y la
  // fusión conserva su estado, así que no hay nada que repintar.
  if (efectivo.conservado) return;
  const textos = datos.textos ?? { nivel: {}, estado: {} };
  modelo = efectivo.modelo;
  if (!modelo) {
    m.raiz.setAttribute('data-estado', 'sin-datos');
    if (m.estado) m.estado.textContent = textos.estado['sin-datos'] ?? 'Todavía sin medición de actividad.';
    if (m.nivel) m.nivel.textContent = '';
    if (m.edad) m.edad.textContent = '';
    if (m.adentro) m.adentro.textContent = '—';
    if (m.capacidad) m.capacidad.textContent = '—';
    if (m.resumen) m.resumen.textContent = textos.estado['sin-datos'] ?? 'Todavía sin medición de actividad.';
    return;
  }
  const estado = modelo.estado || 'sin-datos';
  m.raiz.setAttribute('data-estado', estado);
  if (m.estado) m.estado.textContent = textos.estado[estado] ?? textos.estado['sin-datos'] ?? '';
  if (m.nivel) {
    const etiqueta = modelo.nivel ? (textos.nivel[modelo.nivel] ?? '') : '';
    const cuenta =
      typeof modelo.adentro === 'number' && modelo.capacidad
        ? `${modelo.adentro}/${modelo.capacidad}`
        : '';
    m.nivel.textContent = cuenta ? `${etiqueta} · ${cuenta} adentro` : etiqueta;
  }
  if (m.edad) {
    const edad = edadTexto(modelo.edadMs);
    m.edad.textContent = estado === 'stale' && edad ? `${edad} · puede estar atrasado` : edad;
  }
  if (m.banda) m.banda.textContent = modelo.bandaTexto ?? '';
  // Variante gráfica: números grandes adentro/capacidad + resumen accesible.
  // Inalcanzable o sin datos pinta "—", jamás un 0 que afirme un mundo vacío.
  {
    const contable =
      typeof modelo.adentro === 'number' && (estado === 'ok' || estado === 'vacio' || estado === 'stale');
    const dentro = contable ? String(modelo.adentro) : '—';
    const tope = typeof modelo.capacidad === 'number' ? String(modelo.capacidad) : '—';
    if (m.adentro) m.adentro.textContent = dentro;
    if (m.capacidad) m.capacidad.textContent = tope;
    if (m.resumen) {
      m.resumen.textContent = contable
        ? `${dentro} de ${tope} adentro`
        : (textos.estado[estado] ?? textos.estado['sin-datos'] ?? '');
    }
  }

  const alto = Number(m.raiz.getAttribute('data-alto') ?? 48);
  const ancho = Number(m.raiz.getAttribute('data-ancho') ?? 288);
  const escala = Number(m.raiz.getAttribute('data-escala') ?? 8);
  const anchoBarra = ancho / 24;
  const curva = modelo.curva ?? [];
  m.puntos.forEach((nodo, i) => {
    const p = curva[i];
    const b = barraHora(p, alto, escala);
    nodo.setAttribute('y', String(b.y));
    nodo.setAttribute('height', String(b.alto));
    nodo.setAttribute('data-cubierto', b.confiable ? 'si' : 'no');
    const hora = String(p?.hora ?? i).padStart(2, '0');
    nodo.setAttribute('aria-hidden', 'true');
    nodo.setAttribute('data-hora', hora);
  });
  if (m.ahora && modelo.ahora && Number.isInteger(modelo.ahora.hora)) {
    m.ahora.setAttribute('x', String(Number((modelo.ahora.hora * anchoBarra).toFixed(2))));
  }
}

export interface Insignia {
  nodo: Element;
  unidad: string;
}

/** Chips "En línea · N/M" de las tarjetas: otro montaje del mismo modelo. */
export function descubrirInsignias(doc: Document): Insignia[] {
  const lista: Insignia[] = [];
  doc.querySelectorAll('[data-badge]').forEach((nodo) => {
    lista.push({ nodo, unidad: nodo.getAttribute('data-badge') || '__flota__' });
  });
  return lista;
}

/** Mismo texto que renderiza la tarjeta en el servidor, para no divergir. */
export function textoInsignia(modelo: ModeloVista | undefined): string {
  if (!modelo) return 'Sin respuesta · pregunta en Discord';
  if (modelo.estado === 'sin-config') return '';
  if (!modelo.conConteo && (modelo.estado === 'ok' || modelo.estado === 'stale')) return 'En línea';
  if (typeof modelo.adentro === 'number' && (modelo.estado === 'ok' || modelo.estado === 'vacio' || modelo.estado === 'stale')) {
    return modelo.capacidad ? `En línea · ${modelo.adentro}/${modelo.capacidad}` : `En línea · ${modelo.adentro}`;
  }
  return 'Sin respuesta · pregunta en Discord';
}

export function aplicarInsignias(insignias: Insignia[], datos: RespuestaPresencia): void {
  for (const i of insignias) {
    const efectivo = modeloEfectivo(i.unidad, modeloPara(i.unidad, datos));
    // Primer fallo seguido: el badge conserva lo pintado (no se toca el DOM).
    if (efectivo.conservado) continue;
    const modelo = efectivo.modelo;
    const texto = textoInsignia(modelo);
    // El punto de estado lleva el texto dentro de un hijo .sr-only (ServerGrid
    // comprimido); otros montajes sin ese hijo conservan el textContent directo.
    const interno =
      typeof (i.nodo as Element).querySelector === 'function'
        ? (i.nodo as Element).querySelector('.sr-only')
        : null;
    if (interno) {
      interno.textContent = texto;
      try {
        i.nodo.setAttribute('title', texto);
      } catch {
        /* nodos de juguete sin setAttribute real: no pasa nada */
      }
    } else {
      i.nodo.textContent = texto;
    }
    i.nodo.setAttribute('data-viva', texto.startsWith('En línea') ? 'si' : 'no');
  }
}

export interface OpcionesRefresco {
  fetchFn: (url: string) => Promise<{ ok: boolean; json: () => Promise<RespuestaPresencia> }>;
  url?: string;
  intervaloMs?: number;
  insignias?: Insignia[];
  /** Inyectable para pruebas: dice si la pestaña está visible. */
  visible?: () => boolean;
  temporizador?: (fn: () => void, ms: number) => unknown;
}

/**
 * Arranca el bucle compartido. Devuelve el cierre. Con la pestaña oculta no
 * pregunta (y al volver a ponerse visible pregunta de una).
 */
export function iniciarRefresco(montos: Monto[], opciones: OpcionesRefresco): () => void {
  if (!montos.length && !(opciones.insignias ?? []).length) return () => {};
  const insignias = opciones.insignias ?? [];
  const url = opciones.url ?? '/api/presencia';
  const fetchFn = opciones.fetchFn;
  const visible =
    opciones.visible ?? (() => (typeof document === 'undefined' ? true : !document.hidden));
  const programar =
    opciones.temporizador ?? ((fn: () => void, ms: number) => setInterval(fn, ms));
  let cerrado = false;

  const unaVuelta = async () => {
    if (cerrado || !visible()) return;
    try {
      const r = await fetchFn(url);
      if (!r.ok) return; // sin red: se queda lo que ya había en pantalla
      const datos = await r.json();
      for (const m of montos) aplicarMonto(m, datos, modeloPara(m.unidad, datos));
      aplicarInsignias(insignias, datos);
    } catch {
      /* JSON roto o fetch fallido: no se toca el DOM */
    }
  };

  const alto = programar(unaVuelta, opciones.intervaloMs ?? 30_000);
  void unaVuelta();
  if (typeof document !== 'undefined' && 'addEventListener' in document) {
    document.addEventListener('visibilitychange', () => {
      if (!cerrado && visible()) void unaVuelta();
    });
  }
  return () => {
    cerrado = true;
    if (typeof clearInterval === 'function') clearInterval(alto as ReturnType<typeof setInterval>);
  };
}

let bucleListo = false;

/**
 * Un solo bucle por página aunque varios componentes lo pidan (ServerGrid y
 * Trafico conviven; Astro deduplica el script pero no el estado del módulo).
 */
export function asegurarRefresco(doc: Document, fetchFn?: OpcionesRefresco['fetchFn']): void {
  if (bucleListo) return;
  const montos = descubrirMontos(doc);
  const insignias = descubrirInsignias(doc);
  if (!montos.length && !insignias.length) return;
  const intervalo = Number(montos[0]?.raiz.getAttribute('data-intervalo')) || 30_000;
  bucleListo = true;
  iniciarRefresco(montos, {
    fetchFn: fetchFn ?? ((url: string) => fetch(url) as unknown as Promise<{ ok: boolean; json: () => Promise<RespuestaPresencia> }>),
    intervaloMs: intervalo,
    insignias,
  });
}

/** Solo para pruebas: permite volver a armar el bucle en otra página. */
export function reiniciarBucle(): void {
  bucleListo = false;
}
