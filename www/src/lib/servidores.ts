// Lista de servidores desde SERVERS_JSON (env, parseado por request).
// Formato: [{name, host?, port?, version?, description?, pieIzq?, pieDer?}]

export interface Insignia {
  texto: string;
  verde: boolean;
}

import { getLiveStatus, type LiveStatus } from './mcstatus.ts';

export interface ServidorCfg {
  nombre: string;
  avatar: string;
  letra: string;
  direccion: string;
  subdireccion: string;
  insignias: Insignia[];
  descripcion: string;
  pieIzq: string;
  pieDer: string;
  host: string;
  port: number;
  edition: 'java' | 'bedrock';
  backend?: string;
  live?: LiveStatus;
}

const AVATARES = ['v1', 'v2', 'v3'];

function iniciales(nombre: string, i: number): string {
  const letras = nombre
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return letras || `S${i + 1}`;
}

export function loadServidores(raw: string | undefined): ServidorCfg[] {
  if (!raw || !raw.trim()) return [];
  let arr: unknown;
  try {
    arr = JSON.parse(raw);
  } catch (e) {
    console.error('[www] SERVERS_JSON inválido (no es JSON):', (e as Error).message);
    return [];
  }
  if (!Array.isArray(arr)) {
    console.error('[www] SERVERS_JSON inválido: se esperaba un array.');
    return [];
  }
  return arr.map((s, i) => {
    const e = (s ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v : '');
    const nombre = str(e['name']) || `Servidor ${i + 1}`;
    const host = str(e['host']);
    const edition = str(e['edition']).toLowerCase() === 'bedrock' ? 'bedrock' : 'java';
    const portRaw = typeof e['port'] === 'number' ? String(e['port']) : str(e['port']);
    const port = Number.parseInt(portRaw, 10);
    const portNum = Number.isInteger(port) && port > 0 ? port : edition === 'bedrock' ? 19132 : 25565;
    return {
      nombre,
      avatar: AVATARES[i % AVATARES.length],
      letra: str(e['letra']) || iniciales(nombre, i),
      // Puerto siempre explícito en lo visible: evita fallos al copiar
      // (algunos clientes no asumen el puerto por defecto).
      direccion: host ? `${host}:${portRaw || String(portNum)}` : 'IP por mensaje privado',
      subdireccion: host ? 'COPIA Y PEGA' : 'DISCORD',
      insignias: [
        { texto: '● Whitelist', verde: true },
        { texto: str(e['version']) || (edition === 'bedrock' ? 'Bedrock' : 'Java · Última versión'), verde: false },
      ],
      descripcion: str(e['description']),
      pieIzq: str(e['pieIzq']),
      pieDer: str(e['pieDer']),
      host,
      port: portNum,
      edition,
      backend: str(e['backend']) || undefined,
    };
  });
}

export async function loadLiveStatuses(servidores: ServidorCfg[]): Promise<void> {
  await Promise.all(
    servidores.map(async (s) => {
      if (!s.host) return;
      try {
        s.live = await getLiveStatus(s.host, s.port, s.edition);
      } catch {
        s.live = { online: false };
      }
    }),
  );
  // Mismo backend Java + Bedrock (p. ej. Paper + Geyser): el conteo SLP del
  // Java ya incluye a los jugadores Bedrock, así que la tarjeta Bedrock sin
  // conteo propio hereda el del Java de su mismo `backend` (o del primer
  // Java en línea si no declara backend).
  for (const s of servidores) {
    if (s.edition !== 'bedrock' || !s.live?.online || s.live.players !== undefined) continue;
    const java =
      servidores.find(
        (j) =>
          j.edition === 'java' &&
          j.live?.online &&
          j.live.players !== undefined &&
          (s.backend === undefined || j.backend === s.backend),
      );
    if (java?.live) s.live = { online: true, players: java.live.players, max: java.live.max };
  }
}
