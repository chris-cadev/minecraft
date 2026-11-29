// Donación vía Stripe Payment Link (env, leído por request).
// Sin URL válida → visible=false (sin botón): el landing oculta la sección
// y la página sigue 200. Solo etiqueta meta/mes, nunca recaudado.

const URL_RE = /^https:\/\/(buy|donate)\.stripe\.com\/.+/;
const MES_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface DatosDonar {
  donateUrl: string;
  meta: number;
  mes: string;
  visible: boolean;
}

export function loadDonaciones(raw?: {
  url?: string | undefined;
  meta?: string | undefined;
  mes?: string | undefined;
}): DatosDonar {
  const url = (raw?.url ?? '').trim();
  const visible = URL_RE.test(url);
  const metaNum = Number((raw?.meta ?? '').trim());
  const meta = Number.isFinite(metaNum) && metaNum > 0 ? Math.floor(metaNum) : 120;
  const mesRaw = (raw?.mes ?? '').trim();
  const mes = MES_RE.test(mesRaw) ? mesRaw : new Date().toISOString().slice(0, 7);
  return { donateUrl: visible ? url : '', meta, mes, visible };
}
