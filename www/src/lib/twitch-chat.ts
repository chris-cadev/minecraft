// Ingesta del chat de Twitch en el servidor (solo lectura, anónima).
// Una conexión IRC por proceso (www y admin ingieren por separado contra
// el mismo SQLite en WAL): al arrancar hace PASS/NICK/JOIN y guarda cada
// PRIVMSG como pendiente de curación. Sin TWITCH_CHANNEL no se abre nada.
import { loadCanal } from './stream.ts';
import { saveChatMessage } from './db.ts';

const IRC_URL = 'wss://irc-ws.chat.twitch.tv:443';
const REINTENTOS_MS = [5000, 15000, 30000, 60000];

export type ChatLinea =
  | { tipo: 'ping' }
  | { tipo: 'mensaje'; sender: string; text: string }
  | { tipo: 'otro' };

/** Parte una línea IRC cruda (sin \\r\\n) en ping, mensaje u otra. */
export function parseIrcLinea(linea: string): ChatLinea {
  if (linea.startsWith('PING')) return { tipo: 'ping' };
  const m = linea.match(/^:([^!@]+)![^ ]* PRIVMSG #[^ ]+ :(.*)$/);
  if (m) return { tipo: 'mensaje', sender: m[1], text: m[2] };
  return { tipo: 'otro' };
}

export interface Enchufe {
  send(datos: string): void;
  close(): void;
  addEventListener(tipo: string, fn: (ev: { data?: unknown }) => void): void;
}

export interface IngestOpciones {
  canal: string;
  crearSocket: () => Enchufe;
  guardar?: (sender: string, text: string) => void;
  reintentosMs?: number[];
}

export interface IngestHandle {
  canal: string;
  cerrar: () => void;
}

/** Bucle IRC con backoff. El transporte se inyecta para probar sin red. */
export function startChatIngest(op: IngestOpciones): IngestHandle {
  const guardar = op.guardar ?? ((s, t) => void saveChatMessage(s, t));
  const pausas = op.reintentosMs ?? REINTENTOS_MS;
  let cerrado = false;
  let intentos = 0;
  let socket: Enchufe | null = null;
  let temporizador: ReturnType<typeof setTimeout> | null = null;

  const conectar = () => {
    if (cerrado) return;
    const ws = op.crearSocket();
    socket = ws;
    let resto = '';
    ws.addEventListener('open', () => {
      intentos = 0;
      const apodo = `justinfan${Math.floor(1000 + Math.random() * 9000)}`;
      ws.send('PASS SCHMOOPIIE');
      ws.send(`NICK ${apodo}`);
      ws.send(`JOIN #${op.canal}`);
    });
    ws.addEventListener('message', (ev) => {
      const trozo = typeof ev.data === 'string' ? ev.data : '';
      resto += trozo;
      let corte = resto.indexOf('\n');
      while (corte >= 0) {
        const linea = resto.slice(0, corte).replace(/\r$/, '');
        resto = resto.slice(corte + 1);
        const parsed = parseIrcLinea(linea);
        if (parsed.tipo === 'ping') {
          ws.send('PONG :tmi.twitch.tv');
        } else if (parsed.tipo === 'mensaje') {
          guardar(parsed.sender, parsed.text);
        }
        corte = resto.indexOf('\n');
      }
    });
    const reintentar = () => {
      if (cerrado) return;
      const espera = pausas[Math.min(intentos, pausas.length - 1)];
      intentos += 1;
      temporizador = setTimeout(conectar, espera);
    };
    ws.addEventListener('close', reintentar);
    ws.addEventListener('error', () => {
      try {
        ws.close();
      } catch {
        /* el close dispara la reconexión */
      }
    });
  };

  conectar();
  return {
    canal: op.canal,
    cerrar: () => {
      cerrado = true;
      if (temporizador) clearTimeout(temporizador);
      try {
        socket?.close();
      } catch {
        /* ya cerrado */
      }
    },
  };
}

let activo: IngestHandle | null = null;

/**
 * Arranca la ingesta si hay canal y aún no corre (una por proceso).
 * Sin canal → false y ninguna conexión. Idempotente.
 */
export function ensureChatIngest(): boolean {
  // NOTA: process.env a propósito (no astro:env). Los tests de node puro
  // importan este módulo directo y astro:env/server no resuelve fuera de Astro.
  const canal = loadCanal(process.env.TWITCH_CHANNEL);
  if (!canal) return false;
  if (activo && activo.canal === canal) return true;
  if (activo) {
    activo.cerrar();
    activo = null;
  }
  try {
    activo = startChatIngest({ canal, crearSocket: () => new WebSocket(IRC_URL) });
  } catch (e) {
    console.error('[www] ingesta del chat no arranca:', (e as Error).message);
    return false;
  }
  return true;
}
