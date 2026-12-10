// Presencia de los mundos: sondeo en segundo plano + rollup horario + banda
// típica (cambio add-presence-traffic-indicator).
//
// Regla de fondo: un mundo inalcanzable NO es un mundo vacío. `online = null`
// significa "no pudimos mirar" y baja la cobertura; `online = 0` significa
// "miramos y no había nadie". Mezclarlos inventaría noches vacías.
//
// Sin nicks, sin UUIDs, sin pieles: todo lo que sale de aquí son conteos.
import {
  guardarHoraPresencia,
  registrarMuestraPresencia,
  guardarPuntoTipico,
  horasPresenciaEntre,
  muestrasPresencia,
  purgarMuestrasPresencia,
  puntosTipicos,
  ultimaMuestraPresencia,
  type HoraPresencia,
  type MuestraPresencia,
} from './db.ts';
import { esAlcanzable, getLiveStatus, type LiveStatus } from './mcstatus.ts';
import { loadServidores, type ServidorCfg } from './servidores.ts';

// Reexportado: el servidor y el navegador imprimen la edad igual.
export { edadTexto } from './presencia-client.ts';

/** Unidad que suma todos los mundos (la cifra "ahora hay N adentro"). */
export const FLOTA = '__flota__';

const MS_HORA = 3_600_000;

export interface ConfigPresencia {
  /** Cada cuánto se sondea cada mundo. */
  intervaloMs: number;
  /** Zona para "hoy" y para los buckets dia×hora (UTC desplazaría la curva). */
  zona: string;
  /** Ventana de muestras crudas antes de podar. */
  retencionMs: number;
  /** Un intervalo más largo que esto se trata como hueco, no como medición. */
  huecoMaxMs: number;
  /** Coverage mínima de una hora para que entre en la banda aprendida. */
  coverageMin: number;
  /** Días de historial que se miran al aprender. */
  diasObservado: number;
  /** Cuántos días del mismo dia×hora hacen falta para pasar a 'observed'. */
  ocurrenciasMin: number;
  /** Concurrencia mínima para tranquilo / movido / lleno. */
  niveles: [number, number, number];
  /** Más viejo que esto se marca stale. */
  staleMs: number;
}

function entero(v: string | undefined, min: number, porDefecto: number): number {
  const n = Number((v ?? '').trim());
  return Number.isFinite(n) && n >= min ? Math.floor(n) : porDefecto;
}

export function configPresencia(env: NodeJS.ProcessEnv = process.env): ConfigPresencia {
  const intervaloMs = entero(env.PRESENCIA_INTERVALO_MS, 5_000, 60_000);
  const rawNiveles = (env.PRESENCIA_NIVELES ?? '').trim();
  let niveles: [number, number, number] = [1, 3, 6];
  if (rawNiveles) {
    const partes = rawNiveles.split(/[,:\s]+/).map((n) => Number(n));
    if (partes.length === 3 && partes.every((n) => Number.isFinite(n) && n >= 0)) {
      niveles = [
        Math.max(1, Math.floor(partes[0])),
        Math.max(partes[0] + 1, Math.floor(partes[1])),
        Math.max(partes[1] + 1, Math.floor(partes[2])),
      ];
    }
  }
  return {
    intervaloMs,
    zona: (env.PRESENCIA_TZ ?? '').trim() || 'America/Tijuana',
    retencionMs: entero(env.PRESENCIA_RETENCION_MS, MS_HORA, 48 * MS_HORA),
    huecoMaxMs: intervaloMs * 2,
    coverageMin: Math.min(1, Math.max(0, Number(env.PRESENCIA_COVERAGE_MIN) || 0.6)),
    diasObservado: entero(env.PRESENCIA_DIAS_OBSERVADO, 1, 21),
    ocurrenciasMin: entero(env.PRESENCIA_OCURRENCIAS_MIN, 1, 6),
    niveles,
    staleMs: Math.max(3 * intervaloMs, 5 * MS_HORA),
  };
}

// --- Zona local: buckets dia×hora sin depender de UTC ----------------------
// El formatter se cachea por zona (cambio fix-presencia-rollup-block):
// construir uno por muestra costaba ~300µs y con ~17k muestras por tick
// bloqueaba el loop más de 5s. formatToParts es puro y reutilizable.
const formateadoresZona = new Map<string, Intl.DateTimeFormat>();

function formateadorZona(zona: string): Intl.DateTimeFormat {
  let f = formateadoresZona.get(zona);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', {
      timeZone: zona,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      weekday: 'short',
    });
    formateadoresZona.set(zona, f);
  }
  return f;
}

function partsHora(ts: number, zona: string): { anio: number; mes: number; diaMes: number; hora: number; diaSemana: number } {
  const f = formateadorZona(zona);
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(ts)) p[x.type] = x.value;
  const diaSemana: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  let hora = Number(p.hour);
  if (hora === 24) hora = 0;
  const anio = Number(p.year);
  const mes = Number(p.month);
  const diaMes = Number(p.day);
  return {
    anio,
    mes,
    diaMes,
    hora,
    diaSemana: diaSemana[p.weekday] ?? new Date(ts).getUTCDay(),
  };
}

/** Clave `YYYY-MM-DDHH` en la zona del grupo. */
export function claveHora(ts: number, zona: string): string {
  const p = partsHora(ts, zona);
  const z = (n: number) => String(n).padStart(2, '0');
  return `${p.anio}-${z(p.mes)}-${z(p.diaMes)}${z(p.hora)}`;
}

export function diaHora(ts: number, zona: string): { dia: number; hora: number } {
  const p = partsHora(ts, zona);
  return { dia: p.diaSemana, hora: p.hora };
}

/**
 * dia×hora desde una clave local `YYYY-MM-DDHH`. El día de la semana sale de la
 * propia clave: reconstruir un instante y rezonarlo derraparía el bucket.
 */
export function diaHoraDeClave(clave: string): { dia: number; hora: number } {
  const anio = Number(clave.slice(0, 4));
  const mes = Number(clave.slice(5, 7)) - 1;
  const diaMes = Number(clave.slice(8, 10));
  const hora = Number(clave.slice(10, 12));
  if (![anio, mes, diaMes, hora].every(Number.isFinite)) return { dia: 0, hora: 0 };
  return { dia: new Date(Date.UTC(anio, mes, diaMes)).getUTCDay(), hora };
}

// --- Mundos: una fila por backend, no por tarjeta -------------------------

export interface Mundo {
  /** Id de grupo = `backend` si lo declara, si no el nombre de la entrada. */
  id: string;
  titulo: string;
  host: string;
  port: number;
  edition: 'java' | 'bedrock';
  entradas: string[];
}

/**
 * Colapsa Java + Bedrock del mismo backend en UN mundo. Si se sondearan las
 * dos filas, cada jugador contaría dos veces (D3 en design.md).
 */
export function mundos(servidores: ServidorCfg[]): Mundo[] {
  const porId = new Map<string, Mundo>();
  for (const s of servidores) {
    if (!s.host) continue; // sin dirección: no se sondea, no es un cero
    const id = s.backend || s.nombre;
    const existente = porId.get(id);
    if (existente) {
      existente.entradas.push(s.nombre);
      // El Java (SLP) ya trae el conteo de los Bedrock de Geyser: se prefiere.
      if (existente.edition === 'bedrock' && s.edition === 'java') {
        existente.host = s.host;
        existente.port = s.port;
        existente.edition = 'java';
      }
      continue;
    }
    porId.set(id, {
      id,
      titulo: s.nombre.replace(/\s+(java|bedrock)$/i, '').trim() || s.nombre,
      host: s.host,
      port: s.port,
      edition: s.edition,
      entradas: [s.nombre],
    });
  }
  return [...porId.values()];
}

/**
 * Resuelve el objetivo real de cada sondeo desde `PRESENCIA_SONDEO`
 * (cambio fix-www-ttfb-cache-poller): mapa JSON `backend → host` en env.
 * Vacío o inválido = `host` de `SERVERS_JSON` como hoy (cero supuestos:
 * ningún localhost quemado, otro deploy solo cambia env).
 */
export function resolverSondeo(mundosLista: Mundo[], raw?: string): Mundo[] {
  const texto = (raw ?? process.env.PRESENCIA_SONDEO ?? '').trim();
  if (!texto) return mundosLista;
  let mapa: unknown;
  try {
    mapa = JSON.parse(texto);
  } catch {
    console.error('[www] PRESENCIA_SONDEO inválido (no es JSON): se usa SERVERS_JSON.');
    return mundosLista;
  }
  if (!mapa || typeof mapa !== 'object' || Array.isArray(mapa)) {
    console.error('[www] PRESENCIA_SONDEO inválido (se esperaba mapa backend→host).');
    return mundosLista;
  }
  return mundosLista.map((m) => {
    const host = (mapa as Record<string, unknown>)[m.id];
    if (typeof host !== 'string' || !host.trim()) return m;
    return { ...m, host: host.trim() };
  });
}

/** Alinea al rejilla del intervalo: dos escritores → la misma fila. */
export function tsAlineado(ahora: number, intervaloMs: number): number {
  return Math.floor(ahora / intervaloMs) * intervaloMs;
}

export interface FilaSondeo {
  unidad: string;
  online: number | null;
  max: number | null;
  reachable: boolean;
}

/** Suma la flota: hueco si algún mundo no respondió (la suma sería corta). */
export function filaFlota(ts: number, filas: FilaSondeo[]): MuestraPresencia {
  const conocidas = filas.filter((f) => f.online !== null);
  const todos = filas.length > 0 && conocidas.length === filas.length;
  return {
    unidad: FLOTA,
    ts,
    online: conocidas.length ? conocidas.reduce((a, f) => a + (f.online as number), 0) : null,
    max: conocidas.length ? conocidas.reduce((a, f) => a + (f.max ?? 0), 0) : null,
    reachable: todos,
  };
}

/**
 * Sondea los mundos configurados y guarda las muestras. `sondeo` se inyecta
 * para poder probar sin red.
 */
export async function sondear(
  opciones: {
    ahora?: number;
    conf?: ConfigPresencia;
    sondeo?: (host: string, port: number, edition: 'java' | 'bedrock') => Promise<LiveStatus>;
    servidores?: ServidorCfg[];
    guardar?: (m: MuestraPresencia) => void;
  } = {},
): Promise<MuestraPresencia[]> {
  const conf = opciones.conf ?? configPresencia();
  const ahora = opciones.ahora ?? Date.now();
  const sondeo = opciones.sondeo ?? ((h, p, e) => getLiveStatus(h, p, e));
  const guardar = opciones.guardar ?? ((m: MuestraPresencia) => registrarMuestraPresencia(m));
  const lista = opciones.servidores ?? loadServidores(process.env.SERVERS_JSON);
  const ts = tsAlineado(ahora, conf.intervaloMs);
  // Objetivo configurable por env (PRESENCIA_SONDEO): en labserv001 son las
  // URLs playit jaladas desde localhost; vacío = SERVERS_JSON como hoy.
  const objetivos = resolverSondeo(mundos(lista));
  const resultado = await Promise.all(
    objetivos.map(async (m) => {
      let status: LiveStatus;
      try {
        status = await sondeo(m.host, m.port, m.edition);
      } catch {
        status = { online: false, reachable: false };
      }
      const reachable = esAlcanzable(status);
      const fila: FilaSondeo = {
        unidad: m.id,
        // Conteo solo si respondió; si no, hueco (nunca 0 por fallo).
        online: reachable && typeof status.players === 'number' ? status.players : null,
        max: reachable && typeof status.max === 'number' ? status.max : null,
        reachable,
      };
      return fila;
    }),
  );
  const filas: MuestraPresencia[] = resultado.map((f) => ({ ...f, ts }));
  if (!filas.length) return filas;
  filas.push(filaFlota(ts, resultado));
  for (const f of filas) guardar(f);
  purgarMuestrasPresencia(ts - conf.retencionMs);
  return filas;
}

// --- Rollup horario -------------------------------------------------------

export interface FilaSerie {
  ts: number;
  online: number | null;
  reachable: boolean;
}

/**
 * Integra la serie de una unidad. Por cada intervalo entre muestras:
 *  - gap > huecoMaxMs      → no se atribuye nada (queda como no medido)
 *  - reachable con conteo  → media + trafico cuando hay >=1 dentro
 *  - reachable sin conteo  → cuenta cobertura, no puede afirmar vacío
 *  - sin respuesta         → hueco
 */
export function integrar(
  filas: FilaSerie[],
  conf: ConfigPresencia,
  zona = conf.zona,
): Map<string, { dt: number; dtOcupado: number; dtMedido: number; suma: number; pico: number; muestras: number; alcanzables: number }> {
  const buckets = new Map<
    string,
    { dt: number; dtOcupado: number; dtMedido: number; suma: number; pico: number; muestras: number; alcanzables: number }
  >();
  const dar = (clave: string) => {
    let b = buckets.get(clave);
    if (!b) {
      b = { dt: 0, dtOcupado: 0, dtMedido: 0, suma: 0, pico: 0, muestras: 0, alcanzables: 0 };
      buckets.set(clave, b);
    }
    return b;
  };
  const orden = [...filas].sort((a, b) => a.ts - b.ts);
  for (let i = 0; i < orden.length; i++) {
    const actual = orden[i];
    const proximo = orden[i + 1];
    if (actual.reachable) {
      const b = dar(claveHora(actual.ts, zona));
      b.alcanzables++;
      if (actual.online !== null) b.muestras++;
    }
    if (!proximo) break;
    let dt = proximo.ts - actual.ts;
    if (dt <= 0) continue;
    if (dt > conf.huecoMaxMs) continue; // hueco: no se interpola
    if (dt > MS_HORA) dt = MS_HORA;
    const b = dar(claveHora(actual.ts, zona));
    b.dt += dt;
    if (actual.online !== null) {
      b.dtMedido += dt;
      b.suma += actual.online * dt;
      b.pico = Math.max(b.pico, actual.online);
      if (actual.online >= 1) b.dtOcupado += dt;
    }
  }
  return buckets;
}

/** Consolida a `presencia_horas` las unidades con muestras en la ventana. */
export function consolidarHoras(
  opciones: { ahora?: number; conf?: ConfigPresencia; desde?: number } = {},
): number {
  const conf = opciones.conf ?? configPresencia();
  const ahora = opciones.ahora ?? Date.now();
  const desde = opciones.desde ?? ahora - conf.retencionMs;
  const muestras = muestrasPresencia(desde - conf.huecoMaxMs, ahora);
  const porUnidad = new Map<string, FilaSerie[]>();
  for (const m of muestras) {
    const lista = porUnidad.get(m.unidad) ?? [];
    lista.push({ ts: m.ts, online: m.online, reachable: m.reachable });
    porUnidad.set(m.unidad, lista);
  }
  let filas = 0;
  for (const [unidad, serie] of porUnidad) {
    const buckets = integrar(serie, conf);
    for (const [clave, b] of buckets) {
      // Esperado = rejilla de intervalos dentro de la hora.
      const cubetas = Math.max(1, Math.round(MS_HORA / conf.intervaloMs));
      const cobertura = Math.min(1, b.alcanzables / cubetas);
      const fila: HoraPresencia = {
        unidad,
        hora: clave,
        media: b.dtMedido > 0 ? Number((b.suma / b.dtMedido).toFixed(3)) : null,
        pico: b.dtMedido > 0 ? b.pico : null,
        traficoMinutos: Number((b.dtOcupado / 60_000).toFixed(2)),
        muestras: b.muestras,
        alcanzables: b.alcanzables,
        coverage: Number(cobertura.toFixed(3)),
      };
      guardarHoraPresencia(fila);
      filas++;
    }
  }
  return filas;
}

/**
 * Pinta las tarjetas desde la última muestra (sin sondear en el render).
 * `live.online` = el mundo respondió; `players` puede faltar (NetherNet).
 * Sin muestra alguna: `{online:false}` → la tarjeta sale con el chip
 * "Sin respuesta · pregunta en Discord" de siempre.
 */
export function aplicarMuestras(
  servidores: ServidorCfg[],
  opciones: { ahora?: number; conf?: ConfigPresencia } = {},
): void {
  for (const s of servidores) {
    if (!s.host) {
      s.live = undefined;
      continue;
    }
    const u = ultimaMuestraPresencia(s.backend || s.nombre);
    s.live =
      u && u.reachable
        ? { online: true, reachable: true, players: u.online ?? undefined, max: u.max ?? undefined }
        : { online: false, reachable: false };
  }
}

// --- Banda típica: declarada primero, aprendida después -------------------

/**
 * Acepta `[[24]×7]`, `{"1":[24 nums]}` o `[{dia,hora,p50,p75}]`. Malformed →
 * 0 filas sembradas, nunca lanza (una env rota no tumba la página).
 */
export function sembrarBaseline(
  raw: string | undefined,
  unidad: string = FLOTA,
): number {
  const texto = (raw ?? '').trim();
  if (!texto) return 0;
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    console.error('[www] PRESENCIA_BASELINE inválido (no es JSON).');
    return 0;
  }
  const puntos: { dia: number; hora: number; p50: number; p75: number }[] = [];
  const empujar = (dia: unknown, hora: unknown, v: unknown, alto: unknown) => {
    const d = Number(dia);
    const h = Number(hora);
    const p50 = Number(v);
    const p75 = Number(alto);
    if (!Number.isInteger(d) || d < 0 || d > 6) return;
    if (!Number.isInteger(h) || h < 0 || h > 23) return;
    if (!Number.isFinite(p50) || p50 < 0) return;
    puntos.push({ dia: d, hora: h, p50, p75: Number.isFinite(p75) && p75 >= p50 ? p75 : p50 });
  };
  if (Array.isArray(datos) && Array.isArray(datos[0])) {
    (datos as unknown[][]).slice(0, 7).forEach((fila, dia) => {
      fila.slice(0, 24).forEach((v, hora) => empujar(dia, hora, v, v));
    });
  } else if (Array.isArray(datos)) {
    for (const item of datos as Record<string, unknown>[]) {
      if (!item || typeof item !== 'object') continue;
      empujar(item['dia'], item['hora'], item['p50'] ?? item['valor'], item['p75'] ?? item['p50']);
    }
  } else if (datos && typeof datos === 'object') {
    for (const [k, fila] of Object.entries(datos as Record<string, unknown>)) {
      if (!Array.isArray(fila)) continue;
      fila.slice(0, 24).forEach((v, hora) => empujar(k, hora, v, v));
    }
  }
  for (const p of puntos) {
    guardarPuntoTipico({
      unidad,
      dia: p.dia,
      hora: p.hora,
      p50: p.p50,
      p75: p.p75,
      coverage: 0,
      fuente: 'declared',
      dias: 0,
    });
  }
  return puntos.length;
}

function cuantil(ordenado: number[], q: number): number | null {
  if (!ordenado.length) return null;
  const i = Math.min(ordenado.length - 1, Math.max(0, Math.round(q * (ordenado.length - 1))));
  return Number(ordenado[i].toFixed(2));
}

/**
 * Aprende de las horas rollupeadas: un bucket dia×hora pasa a 'observed' solo
 * cuando tiene suficientes días con cobertura suficiente. Si no, se queda con
 * lo declarado (no se toca esa fila).
 */
export function aprenderTipica(
  opciones: { ahora?: number; conf?: ConfigPresencia; unidad?: string } = {},
): { unidad: string; observados: number } {
  const conf = opciones.conf ?? configPresencia();
  const ahora = opciones.ahora ?? Date.now();
  const unidad = opciones.unidad ?? FLOTA;
  const desde = claveHora(ahora - conf.diasObservado * 24 * MS_HORA, conf.zona);
  const hasta = claveHora(ahora, conf.zona);
  const horas = horasPresenciaEntre(unidad, desde, hasta);
  const grupos = new Map<string, { dia: number; hora: number; medias: number[]; coberturas: number[]; dias: Set<string> }>();
  for (const h of horas) {
    if (h.media === null || h.coverage < conf.coverageMin) continue; // hueco o mal medido
    const dh = diaHoraDeClave(h.hora);
    const clave = `${dh.dia}-${dh.hora}`;
    const g = grupos.get(clave) ?? { dia: dh.dia, hora: dh.hora, medias: [], coberturas: [], dias: new Set<string>() };
    g.medias.push(h.media);
    g.coberturas.push(h.coverage);
    g.dias.add(h.hora.slice(0, 10));
    grupos.set(clave, g);
  }
  let observados = 0;
  for (const g of grupos.values()) {
    // Historia insuficiente: la fila declarada sigue mandando.
    if (g.medias.length < conf.ocurrenciasMin || g.dias.size < conf.ocurrenciasMin) continue;
    const orden = [...g.medias].sort((a, b) => a - b);
    guardarPuntoTipico({
      unidad,
      dia: g.dia,
      hora: g.hora,
      p50: cuantil(orden, 0.5),
      p75: cuantil(orden, 0.75),
      coverage: Number((g.coberturas.reduce((a, b) => a + b, 0) / g.coberturas.length).toFixed(3)),
      fuente: 'observed',
      dias: g.dias.size,
    });
    observados++;
  }
  return { unidad, observados };
}

// --- Modelo de vista (SSR + endpoint + componente, la misma fuente) -------

export type EstadoPresencia = 'sin-config' | 'sin-datos' | 'sin-respuesta' | 'vacio' | 'ok' | 'stale';

export type Nivel = 'vacio' | 'tranquilo' | 'movido' | 'lleno';

export interface PuntoCurva {
  clave: string;
  dia: number;
  hora: number;
  media: number | null;
  pico: number | null;
  coverage: number;
  p50: number | null;
  p75: number | null;
  traficoHoras: number;
}

export interface ModeloPresencia {
  unidad: string;
  estado: EstadoPresencia;
  nivel: Nivel | null;
  /** Concurrencia ahora; null = no se puede afirmar. */
  adentro: number | null;
  capacidad: number | null;
  edadMs: number | null;
  /** false = reachable sin conteo (NetherNet): "En línea" sin números. */
  conConteo: boolean;
  banda: { p50: number | null; p75: number | null; fuente: 'declared' | 'observed' } | null;
  /** "suele estar lleno 20:00–23:00"; cadena vacía si no hay patrón. */
  bandaTexto: string;
  curva: PuntoCurva[];
  traficoHoyHoras: number;
  ahora: { dia: number; hora: number };
  coberturaHoy: number;
}

export function nivelDe(adentro: number | null, conf: ConfigPresencia): Nivel | null {
  if (adentro === null) return null;
  const [t, m, l] = conf.niveles;
  if (adentro < t) return 'vacio';
  if (adentro < m) return 'tranquilo';
  if (adentro < l) return 'movido';
  return 'lleno';
}

/** Etiquetas en español, una sola vez para que servidor y cliente coincidan. */
export const TEXTOS_NIVEL: Record<Nivel, string> = {
  vacio: 'casi vacío',
  tranquilo: 'tranquilo',
  movido: 'movido',
  lleno: 'lleno',
};

/** Un texto por estado, incluido el siguiente paso (nunca un "error"). */
export const TEXTOS_ESTADO: Record<EstadoPresencia, string> = {
  'sin-config': 'Aún no hay mundos con dirección visible.',
  'sin-datos': 'Todavía sin medición de actividad.',
  'sin-respuesta': 'Sin respuesta · pregunta en Discord',
  vacio: 'Ahora casi vacío',
  ok: 'Alguien adentro',
  stale: 'Datos algo atrasados',
};

/** Copy de la banda típica: "suele estar movido 19:00–23:00". */
export function textoBanda(
  puntos: { dia: number; hora: number; p50: number | null }[],
  conf: ConfigPresencia,
): string {
  if (!puntos.length) return '';
  const [, movido, lleno] = conf.niveles;
  const activas = puntos.filter((p) => p.p50 !== null && p.p50 >= movido);
  if (!activas.length) return '';
  const palabra = puntos.some((p) => p.p50 !== null && p.p50 >= lleno) ? 'lleno' : 'movido';
  const orden = [...new Set(activas.map((p) => p.hora))].sort((a, b) => a - b);
  const z = (n: number) => String(n).padStart(2, '0');
  return `suele estar ${palabra} ${z(orden[0])}:00–${z(orden[orden.length - 1] + 1)}:00`;
}

export function modeloPresencia(
  unidad: string,
  opciones: { ahora?: number; conf?: ConfigPresencia } = {},
): ModeloPresencia {
  const conf = opciones.conf ?? configPresencia();
  const ahora = opciones.ahora ?? Date.now();
  const dh = diaHora(ahora, conf.zona);
  const base: ModeloPresencia = {
    unidad,
    estado: 'sin-datos',
    nivel: null,
    adentro: null,
    capacidad: null,
    edadMs: null,
    conConteo: false,
    banda: null,
    bandaTexto: '',
    curva: [],
    traficoHoyHoras: 0,
    ahora: dh,
    coberturaHoy: 0,
  };

  const mundosConfig = mundos(loadServidores(process.env.SERVERS_JSON));
  if (!mundosConfig.length) {
    // Sin dirección configurada: no hay sección que pintar (estado 'sin-config').
    return { ...base, estado: 'sin-config' };
  }
  const ultima = ultimaMuestraPresencia(unidad);
  if (!ultima) return base; // configurado pero aún sin muestras
  base.edadMs = Math.max(0, ahora - ultima.ts);
  base.capacidad = ultima.max;
  base.adentro = ultima.online;
  base.conConteo = ultima.online !== null;
  base.nivel = nivelDe(ultima.online, conf);
  if (base.edadMs > conf.staleMs) base.estado = 'stale';
  else if (!ultima.reachable) base.estado = 'sin-respuesta';
  else if (ultima.online === 0) base.estado = 'vacio';
  else base.estado = 'ok';

  // Curva de hoy en la zona local, con la banda del mismo dia de la semana.
  const claveAhora = claveHora(ahora, conf.zona);
  const desde = `${claveAhora.slice(0, 10)}00`;
  const horas = horasPresenciaEntre(unidad, desde, claveAhora);
  const tipicas = puntosTipicos(unidad);
  const porDiaHora = new Map(tipicas.map((t) => [`${t.dia}-${t.hora}`, t] as const));
  const medido = horas.filter((h) => h.coverage >= conf.coverageMin);
  base.coberturaHoy = horas.length ? Number((medido.length / horas.length).toFixed(3)) : 0;
  base.traficoHoyHoras = Number(
    (horas.reduce((a, h) => a + h.traficoMinutos, 0) / 60).toFixed(2),
  );
  base.curva = horas.map((h) => {
    const d = diaHoraDeClave(h.hora);
    const t = porDiaHora.get(`${d.dia}-${d.hora}`);
    // Coverage baja = hueco en la curva, jamás una línea que cae a cero.
    const confiable = h.coverage >= conf.coverageMin;
    return {
      clave: h.hora,
      dia: d.dia,
      hora: d.hora,
      media: confiable ? h.media : null,
      pico: confiable ? h.pico : null,
      coverage: h.coverage,
      p50: t?.p50 ?? null,
      p75: t?.p75 ?? null,
      traficoHoras: Number((h.traficoMinutos / 60).toFixed(2)),
    };
  });
  const actual = porDiaHora.get(`${dh.dia}-${dh.hora}`);
  if (actual && (actual.p50 !== null || actual.p75 !== null)) {
    base.banda = { p50: actual.p50, p75: actual.p75, fuente: actual.fuente };
  }
  base.bandaTexto = textoBanda(tipicas.filter((t) => t.dia === dh.dia), conf);
  // Banda sin historia y sin declarar: el componente pinta solo el nivel.
  return base;
}

// --- Escritor: un solo proceso sondea (D2 en design.md) -------------------

/**
 * Siembra las líneas declaradas desde `PRESENCIA_BASELINE`. Acepta un perfil
 * 7×24 (para la flota) o un mapa `{unidad: perfil}`.
 */
export function sembrarBaselines(
  raw: string | undefined,
  porDefecto: string = FLOTA,
): number {
  const texto = (raw ?? '').trim();
  if (!texto) return 0;
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    console.error('[www] PRESENCIA_BASELINE inválido (no es JSON).');
    return 0;
  }
  const esPerfil = (v: unknown) =>
    Array.isArray(v) && (Array.isArray(v[0]) || typeof v[0] === 'number' || v[0] === null);
  if (!esPerfil(datos) && datos && typeof datos === 'object' && !Array.isArray(datos)) {
    let total = 0;
    for (const [unidad, perfil] of Object.entries(datos as Record<string, unknown>)) {
      total += sembrarBaseline(JSON.stringify(perfil), unidad);
    }
    return total;
  }
  return sembrarBaseline(texto, porDefecto);
}

let temporizador: ReturnType<typeof setInterval> | null = null;
let corriendo = false;
let ultimoAprendizaje = 0;

export function escritorActivo(): boolean {
  return temporizador !== null;
}

export function detenerPoller(): void {
  if (temporizador) clearInterval(temporizador);
  temporizador = null;
  // Si se para a media vuelo, el tick en curso termina su escritura
  // pendiente (síncrona, sin corrupción) y su `finally` ya no pisa nada:
  // el próximo arranque parte de un guard limpio en vez de atorado en true.
  corriendo = false;
}

/** Arranca el bucle si el gate está abierto. Idempotente. */
export function iniciarPoller(conf: ConfigPresencia = configPresencia()): boolean {
  if (temporizador) return true;
  if ((process.env.PRESENCIA_WRITER ?? '').trim() !== '1') return false;
  const lista = loadServidores(process.env.SERVERS_JSON);
  if (!mundos(lista).length) return false;
  sembrarBaselines(process.env.PRESENCIA_BASELINE);
  const unidades = [...mundos(lista).map((m) => m.id), FLOTA];
  // El rollup es horario: recomputarlo cada tick (30s) es trabajo redundante
  // y era parte del bloqueo del loop (fix-presencia-rollup-block). Las
  // muestras sí se guardan cada tick; consolidar+aprender, cada N.
  // PRESENCIA_ROLLUP_CADA solo existe para tests (default 10).
  const CADA_N_TICKS = Math.max(1, entero(process.env.PRESENCIA_ROLLUP_CADA, 1, 10));
  let ticks = 0;
  /** ¿Toca rollup en este tick? Puro y testeable sin relojes. */
  const tocaRollup = (n: number): boolean => n % CADA_N_TICKS === 0;
  const tick = async () => {
    if (corriendo) return;
    corriendo = true;
    try {
      await sondear({ conf, servidores: lista });
      ticks += 1;
      if (!tocaRollup(ticks)) return;
      consolidarHoras({ conf });
      // Aprender una vez por hora basta: la banda es un patrón, no un marcador.
      if (Date.now() - ultimoAprendizaje > MS_HORA) {
        ultimoAprendizaje = Date.now();
        for (const u of unidades) aprenderTipica({ conf, unidad: u });
      }
    } catch (e) {
      console.error('[www] sondeo de presencia falló:', (e as Error).message);
    } finally {
      corriendo = false;
    }
  };
  void tick();
  temporizador = setInterval(() => void tick(), conf.intervaloMs);
  // Que el temporizador no impida cerrar el proceso.
  (temporizador as unknown as { unref?: () => void }).unref?.();
  return true;
}

/** Fallback por request (igual que ensureChatIngest): arranca si toca. */
export function ensurePresencia(): boolean {
  if ((process.env.PRESENCIA_WRITER ?? '').trim() !== '1') return false;
  return iniciarPoller();
}
