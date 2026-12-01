import type { APIRoute } from 'astro';
import {
  FLOTA,
  TEXTOS_ESTADO,
  TEXTOS_NIVEL,
  configPresencia,
  ensurePresencia,
  modeloPresencia,
  mundos,
} from '../../lib/presencia.ts';
import { loadServidores } from '../../lib/servidores.ts';

// Lectura de presencia (cambio add-presence-traffic-indicator).
// Solo conteos: nunca nicks, UUIDs ni pieles. Sin token: es la misma
// información que ya pinta la tarjeta pública, en forma de JSON.
export const prerender = false;

function sinCache(): number {
  // Un intervalo de sondeo: las rafagadas de reload colapsan en una lectura.
  return Math.max(5, Math.round(configPresencia().intervaloMs / 1000));
}

export const GET: APIRoute = ({ url }) => {
  try {
    ensurePresencia();
    const conf = configPresencia();
    const ahora = Date.now();
    const pedido = url.searchParams.get('unidad');
    const json = {
      ahora,
      intervaloMs: conf.intervaloMs,
      zona: conf.zona,
      staleMs: conf.staleMs,
      coverageMin: conf.coverageMin,
      niveles: conf.niveles,
      textos: { nivel: TEXTOS_NIVEL, estado: TEXTOS_ESTADO },
      flota: modeloPresencia(FLOTA, { ahora, conf }),
      grupos: [],
    };
    if (pedido) {
      json.grupos = [modeloPresencia(pedido, { ahora, conf })];
    } else {
      json.grupos = mundos(loadServidores(process.env.SERVERS_JSON)).map((m) =>
        modeloPresencia(m.id, { ahora, conf }),
      );
    }
    return new Response(JSON.stringify(json), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${sinCache()}`,
      },
    });
  } catch (e) {
    // Sin DB accesible o sin entorno: el cliente pinta su estado vacío, no un 500.
    return new Response(
      JSON.stringify({
        ahora: Date.now(),
        error: 'sin-datos',
        flota: { estado: 'sin-datos', nivel: null, adentro: null, capacidad: null, edadMs: null, curva: [], banda: null },
        grupos: [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } },
    );
  }
};
