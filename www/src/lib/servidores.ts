// Lista de servidores desde SERVERS_JSON (env, parseado por request).
// Formato: [{name, host?, port?, version?, description?, pieIzq?, pieDer?}]

export interface Insignia {
  texto: string;
  verde: boolean;
}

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
    const port = typeof e['port'] === 'number' ? String(e['port']) : str(e['port']);
    return {
      nombre,
      avatar: AVATARES[i % AVATARES.length],
      letra: str(e['letra']) || iniciales(nombre, i),
      direccion: host ? host + (port ? `:${port}` : '') : 'IP por mensaje privado',
      subdireccion: host ? 'COPIA Y PEGA' : 'DISCORD',
      insignias: [
        { texto: '● Whitelist', verde: true },
        { texto: str(e['version']) || 'Java · Última versión', verde: false },
      ],
      descripcion: str(e['description']),
      pieIzq: str(e['pieIzq']),
      pieDer: str(e['pieDer']),
    };
  });
}
