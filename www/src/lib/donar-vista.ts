// Vista de la barra de cooperacha para la isla Preact (cambio www-preact-lazy).
// Pura y testeable en node: del JSON de /api/donaciones/resumen a lo que la
// isla pinta. Sin DB, sin red, sin DOM.
export interface DonadorVista {
  nick: string;
  monto: number | null;
  mensaje: string;
  fecha: string;
  titulo: string;
  cara: string;
}

export interface DonarVista {
  meta: number;
  mesBonito: string;
  recaudado: number;
  porcentaje: number;
  estadoTexto: string;
  donadores: DonadorVista[];
}

export interface ResumenJson {
  visible: boolean;
  meta: number;
  mes: string;
  recaudado: number;
  estado: string;
  donadores: { nick: string; monto: number | null; mensaje: string; fecha: string }[];
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TICKET = 50;

export function mesBonito(mes: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(mes);
  if (!m) return mes;
  return `${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

/**
 * Devuelve null cuando el resumen no debe pintarse (sección oculta).
 * Con datos, el texto de estado replica el que pintaba el SSR.
 */
export function vistaDonar(json: ResumenJson): DonarVista | null {
  if (!json.visible) return null;
  const meta = json.meta > 0 ? Math.floor(json.meta) : 200;
  const recaudado = Math.max(0, json.recaudado || 0);
  const porcentaje = Math.min(100, Math.round((recaudado / meta) * 100));
  const apoyos = Math.max(1, Math.ceil(meta / TICKET));
  const faltan = Math.max(0, meta - recaudado);
  const apoyosFaltan = Math.max(1, Math.ceil(faltan / TICKET));
  const estadoTexto =
    recaudado <= 0
      ? `Aún $0 de $${meta}. Faltan ${apoyos} ${apoyos === 1 ? 'apoyo' : 'apoyos'} de $${TICKET}, sé el primero.`
      : recaudado >= meta
        ? 'Meta cubierta. Gracias, todo prendido.'
        : `$${recaudado} de $${meta} (${porcentaje}%). ${apoyosFaltan === 1 ? 'Falta 1 apoyo' : `Faltan ${apoyosFaltan} apoyos`} de $${TICKET}.`;
  return {
    meta,
    mesBonito: mesBonito(json.mes),
    recaudado,
    porcentaje,
    estadoTexto,
    donadores: (json.donadores ?? []).map((d) => ({
      nick: d.nick,
      monto: typeof d.monto === 'number' ? d.monto : null,
      mensaje: d.mensaje ?? '',
      fecha: d.fecha ?? '',
      titulo: typeof d.monto === 'number' ? `${d.nick} donó $${d.monto}` : `${d.nick} donó`,
      cara: `https://minotar.net/helm/${encodeURIComponent(d.nick)}/64.png`,
    })),
  };
}
