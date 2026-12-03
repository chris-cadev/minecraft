// Vista del widget de tráfico para la isla Preact (cambio www-preact-lazy).
// Puro y testeable en node: del JSON de /api/presencia al view-model que la
// isla pinta. El contrato nunca-cero vive aquí igual que en presencia-client:
// inalcanzable o sin datos pinta "—" / "Sin respuesta", jamás un 0.
import {
  barraHora,
  edadTexto,
  modeloPara,
  textoInsignia,
  type ModeloVista,
  type RespuestaPresencia,
} from './presencia-client.ts';

export const GEOMETRIA = { alto: 48, ancho: 288, escala: 8 } as const;

export interface BarraVista {
  x: number;
  y: number;
  width: number;
  height: number;
  cubierto: boolean;
  hora: string;
  titulo: string;
}

export interface BandaVista {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TraficoVista {
  unidad: string;
  estado: string;
  estadoTexto: string;
  nivelTexto: string;
  cuenta: string;
  adentroTexto: string;
  capacidadTexto: string;
  resumenTexto: string;
  etiqueta: string;
  bandaTexto: string;
  edad: string;
  traficoHoyHoras: number;
  ahoraHora: number;
  intervaloMs: number;
  barras: BarraVista[];
  bandas: (BandaVista | null)[];
  insigniaTexto: string;
  insigniaViva: 'si' | 'no';
}

const z2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Convierte la respuesta de /api/presencia en vista para una unidad.
 * Devuelve null cuando no hay modelo (el shell SSR se queda como está).
 */
export function vistaTrafico(
  datos: RespuestaPresencia,
  unidad: string,
  geom: { alto: number; ancho: number; escala: number } = GEOMETRIA,
): TraficoVista | null {
  const modelo = modeloPara(unidad, datos) as (ModeloVista & { bandaTexto?: string; traficoHoyHoras?: number }) | undefined;
  if (!modelo) return null;
  const textos = datos.textos ?? { nivel: {}, estado: {} };
  const estado = modelo.estado || 'sin-datos';
  const nivelTexto = modelo.nivel ? (textos.nivel[modelo.nivel] ?? '') : '';
  const cuenta =
    typeof modelo.adentro === 'number' && modelo.capacidad ? `${modelo.adentro}/${modelo.capacidad}` : '';
  const contable =
    typeof modelo.adentro === 'number' && (estado === 'ok' || estado === 'vacio' || estado === 'stale');
  const adentroTexto = contable ? String(modelo.adentro) : '—';
  const capacidadTexto = typeof modelo.capacidad === 'number' ? String(modelo.capacidad) : '—';
  const resumenTexto = contable
    ? `${adentroTexto} de ${capacidadTexto} adentro`
    : (textos.estado[estado] ?? textos.estado['sin-datos'] ?? '');
  const bandaTexto = modelo.bandaTexto ?? '';
  const etiqueta = `Actividad por hora de hoy, con la franja de lo usual. ${bandaTexto || 'Sin patrón todavía.'} ${resumenTexto}`;
  const edad = modelo.edadMs != null
    ? (estado === 'stale' && edadTexto(modelo.edadMs) ? `${edadTexto(modelo.edadMs)} · puede estar atrasado` : edadTexto(modelo.edadMs))
    : '';

  const coverageMin = typeof datos.coverageMin === 'number' ? datos.coverageMin : 0.6;
  const anchoBarra = geom.ancho / 24;
  const curva = modelo.curva ?? [];
  const porHora = new Map(curva.map((p) => [p.hora, p]));
  const barras: BarraVista[] = Array.from({ length: 24 }, (_, h) => {
    const p = porHora.get(h);
    const b = barraHora(p, geom.alto, geom.escala);
    // barraHora usa coverage fijo 0.6: se revalida contra el coverage real.
    const confiable = b.confiable && (p?.coverage ?? 0) >= coverageMin && p?.media !== null;
    return {
      x: Number((h * anchoBarra + 0.5).toFixed(2)),
      y: confiable ? b.y : geom.alto,
      width: Number((anchoBarra - 2).toFixed(2)),
      height: confiable ? b.alto : 0,
      cubierto: confiable,
      hora: z2(h),
      titulo: confiable && p?.media != null ? `${z2(h)}:00 · ${p.media} adentro` : `${z2(h)}:00 · sin datos`,
    };
  });
  const bandas: (BandaVista | null)[] = Array.from({ length: 24 }, (_, h) => {
    const p = porHora.get(h);
    if (p?.p50 === null || p?.p50 === undefined || p?.p75 === null || p?.p75 === undefined) return null;
    return {
      x: Number((h * anchoBarra).toFixed(2)),
      y: Math.max(0, geom.alto - (Number(p.p75) + 0.5) * geom.escala),
      width: Number((anchoBarra - 1).toFixed(2)),
      height: Math.max(1.5, (Number(p.p75) - Number(p.p50) + 0.5) * geom.escala),
    };
  });

  const insigniaTexto = textoInsignia(modelo);
  return {
    unidad,
    estado,
    estadoTexto: textos.estado[estado] ?? textos.estado['sin-datos'] ?? '',
    nivelTexto,
    cuenta,
    adentroTexto,
    capacidadTexto,
    resumenTexto,
    etiqueta,
    bandaTexto,
    edad,
    traficoHoyHoras: modelo.traficoHoyHoras ?? 0,
    ahoraHora: modelo.ahora && Number.isInteger(modelo.ahora.hora) ? modelo.ahora.hora : 0,
    intervaloMs: datos.intervaloMs ?? 60_000,
    barras,
    bandas,
    insigniaTexto,
    insigniaViva: insigniaTexto.startsWith('En línea') ? 'si' : 'no',
  };
}
