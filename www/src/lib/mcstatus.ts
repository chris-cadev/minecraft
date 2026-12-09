// Ping en vivo a servidores Minecraft (solo lado servidor, nunca desde el navegador).
// - Java: Server List Ping (handshake + status, TCP). Sin auth, solo lectura.
// - Bedrock: RakNet unconnected ping (UDP) con fallback a TCP (NetherNet).
// Timeouts: Java 2.5s; Bedrock RakNet 1.5s + TCP 1.5s (total ≤3s, cambio
// fix-www-ttfb-cache-poller): si no responde, `online: false` y la
// tarjeta muestra "Sin respuesta" en vez de romper la página.
import net from 'node:net';
import dgram from 'node:dgram';

export interface LiveStatus {
  online: boolean;
  /**
   * El sondeo obtuvo una respuesta del server (aunque reporte 0 jugadores).
   * `false` = timeout o error: NO es "nadie adentro", es "no pudimos mirar".
   * Sin este campo el integrador de presencia sumaría huecos como vacíos.
   */
  reachable?: boolean;
  players?: number;
  max?: number;
  latencyMs?: number;
}

/** Alcanzable con el shape actual: `online` implicó siempre respuesta. */
export function esAlcanzable(s?: LiveStatus): boolean {
  if (!s) return false;
  return s.reachable ?? s.online;
}

const JAVA_TIMEOUT_MS = 2500;
const RAKNET_TIMEOUT_MS = 1500;
const TCP_TIMEOUT_MS = 1500;
const CACHE_TTL_MS = 30_000;

const cache = new Map<string, { at: number; status: LiveStatus }>();

function encodeVarInt(n: number): Buffer {
  const out: number[] = [];
  do {
    let b = n & 0x7f;
    n >>>= 7;
    if (n !== 0) b |= 0x80;
    out.push(b);
  } while (n !== 0);
  return Buffer.from(out);
}

function decodeVarInt(buf: Buffer, offset: number): { value: number; next: number } {
  let value = 0;
  let shift = 0;
  let i = offset;
  for (;;) {
    const b = buf[i++];
    value |= (b & 0x7f) << shift;
    shift += 7;
    if ((b & 0x80) === 0) break;
    if (shift > 35) throw new Error('varint demasiado largo');
  }
  return { value, next: i };
}

function pingJava(host: string, port: number): Promise<LiveStatus> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const done = (s: LiveStatus) => {
      try {
        sock.destroy();
      } catch {
        /* ya cerrado */
      }
      resolve(s);
    };
    const timer = setTimeout(() => done({ online: false, reachable: false }), JAVA_TIMEOUT_MS);
    const sock = net.connect(port, host, () => {
      const addr = Buffer.from(host, 'utf8');
      const handshake = Buffer.concat([
        Buffer.from([0x00]),
        encodeVarInt(47),
        encodeVarInt(addr.length),
        addr,
        Buffer.from([(port >> 8) & 0xff, port & 0xff, 0x01]),
      ]);
      sock.write(Buffer.concat([encodeVarInt(handshake.length), handshake]));
      sock.write(Buffer.from([0x01, 0x00])); // status request
    });
    let acc = Buffer.alloc(0);
    sock.on('data', (chunk: Buffer) => {
      acc = Buffer.concat([acc, chunk]);
      try {
        const total = decodeVarInt(acc, 0);
        if (acc.length < total.next + total.value) return; // paquete incompleto
        let off = total.next;
        const id = decodeVarInt(acc, off);
        off = id.next;
        const slen = decodeVarInt(acc, off);
        off = slen.next;
        const json = JSON.parse(acc.subarray(off, off + slen.value).toString('utf8'));
        clearTimeout(timer);
        done({
          online: true,
          reachable: true,
          players: json?.players?.online,
          max: json?.players?.max,
          latencyMs: Date.now() - t0,
        });
      } catch {
        /* paquete parcial o JSON incompleto: seguir esperando */
      }
    });
    sock.on('error', () => {
      clearTimeout(timer);
      done({ online: false, reachable: false });
    });
    sock.on('timeout', () => {
      clearTimeout(timer);
      done({ online: false, reachable: false });
    });
    sock.setTimeout(JAVA_TIMEOUT_MS);
  });
}

const RAKNET_MAGIC = Buffer.from('00ffff00fefefefefdfdfdfd12345678', 'hex');

function pingTcp(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        sock.destroy();
      } catch {
        /* ya cerrado */
      }
      resolve(false);
    }, TCP_TIMEOUT_MS);
    const sock = net.connect(port, host, () => {
      clearTimeout(timer);
      try {
        sock.destroy();
      } catch {
        /* ya cerrado */
      }
      resolve(true);
    });
    sock.on('error', () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}

function pingBedrock(host: string, port: number): Promise<LiveStatus> {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const sock = dgram.createSocket('udp4');
    const done = (s: LiveStatus) => {
      clearTimeout(timer);
      try {
        sock.close();
      } catch {
        /* ya cerrado */
      }
      resolve(s);
    };
    const timer = setTimeout(() => done({ online: false, reachable: false }), RAKNET_TIMEOUT_MS);
    sock.on('message', (msg: Buffer) => {
      try {
        if (msg[0] !== 0x1c) return;
        // 0x1C + int64 timestamp + int64 guid + string(magic? no: len + datos)
        let off = 1 + 8 + 8;
        const len = msg.readUInt16BE(off);
        off += 2;
        const parts = msg.subarray(off, off + len).toString('utf8').split(';');
        clearTimeout(timer);
        // Respondió: aunque `online` salga falso el server sí está mirando,
        // así que esto es una medición (quizá 0 jugadores), no un hueco.
        const jug = Number(parts[4]);
        const cap = Number(parts[5]);
        done({
          online: parts[0] === 'MCPE' || parts.length > 5,
          reachable: true,
          players: Number.isFinite(jug) ? jug : undefined,
          max: Number.isFinite(cap) ? cap : undefined,
          latencyMs: Date.now() - t0,
        });
      } catch {
        /* seguir esperando */
      }
    });
    sock.on('error', () => done({ online: false, reachable: false }));
    const req = Buffer.alloc(1 + 8 + 16 + 8);
    req[0] = 0x01;
    req.writeBigUInt64BE(BigInt(Date.now()), 1);
    RAKNET_MAGIC.copy(req, 9);
    req.writeBigUInt64BE(0x1234567890abcdefn, 25);
    sock.send(req, port, host, (err) => {
      if (err) done({ online: false, reachable: false });
    });
  });
}

export async function getLiveStatus(
  host: string,
  port: number,
  edition: 'java' | 'bedrock',
): Promise<LiveStatus> {
  const key = `${edition}:${host}:${port}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.status;
  let status: LiveStatus;
  if (edition === 'bedrock') {
    status = await pingBedrock(host, port);
    if (!status.online && (await pingTcp(host, port))) {
      // NetherNet no responde al ping RakNet por diseño: si el puerto TCP
      // acepta, el túnel está vivo pero sin conteo de jugadores.
      status = { online: true, reachable: true };
    }
  } else {
    status = await pingJava(host, port);
  }
  cache.set(key, { at: Date.now(), status });
  return status;
}
