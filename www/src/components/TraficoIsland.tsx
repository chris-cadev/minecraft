// Isla del widget de tráfico (cambio www-preact-lazy).
// SSR pinta el shell (estado null, cero-DB); al hidratarse (client:visible)
// pide /api/presencia?unidad= y pinta números y curva. También refresca los
// badges "En línea" de su grupo y re-pregunta cada intervalo como hacía el
// bucle vanilla, pero solo para su unidad y solo tras hacerse visible.
import { useEffect, useRef, useState } from 'preact/hooks';
import '../styles/trafico.css';
import { aplicarInsignias, descubrirInsignias } from '../lib/presencia-client.ts';
import { vistaTrafico, type TraficoVista } from '../lib/trafico-vista.ts';
import type { RespuestaPresencia } from '../lib/presencia-client.ts';

const ALTO = 48;
const ANCHO = 288;
const ESCALA = 8;
const BARRA = ANCHO / 24;
const SIGUIENTE = 'Pregunta en Discord con tu nick y la banda te dice a qué hora hay gente.';

interface Props {
  grupo: string;
  variante?: 'grafica' | 'completa';
  titulo?: string;
  compacto?: boolean;
}

function Curva({ vista }: { vista: TraficoVista | null }) {
  const barras = vista?.barras ?? Array.from({ length: 24 }, (_, h) => ({
    x: h * BARRA + 0.5, y: ALTO, width: BARRA - 2, height: 0, cubierto: false,
    hora: String(h).padStart(2, '0'), titulo: `${String(h).padStart(2, '0')}:00 · sin datos`,
  }));
  const bandas = vista?.bandas ?? Array.from({ length: 24 }, () => null);
  return (
    <figure class="trafico-curva">
      <svg
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        width="100%"
        height={ALTO}
        role="img"
        aria-label={vista?.etiqueta ?? `Actividad por hora de hoy. Cargando actividad…`}
        preserveAspectRatio="none"
      >
        {bandas.map((b, i) =>
          b === null ? null : (
            <rect
              class="trafico-banda-h"
              x={b.x.toFixed(2)}
              y={Math.max(0, b.y).toFixed(2)}
              width={b.width.toFixed(2)}
              height={Math.max(1.5, b.height).toFixed(2)}
              aria-hidden="true"
            />
          ),
        )}
        {barras.map((p) => (
          <rect
            class="trafico-barra"
            data-trafico-punto
            data-hora={p.hora}
            data-cubierto={p.cubierto ? 'si' : 'no'}
            x={p.x.toFixed(2)}
            y={(ALTO - p.height).toFixed(2)}
            width={p.width.toFixed(2)}
            height={p.height.toFixed(2)}
            aria-hidden="true"
          >
            <title>{p.titulo}</title>
          </rect>
        ))}
        <line
          class="trafico-ahora-linea"
          data-trafico-ahora
          x1={(vista?.ahoraHora ?? 0) * BARRA}
          x2={(vista?.ahoraHora ?? 0) * BARRA}
          y1="0"
          y2={ALTO}
        />
      </svg>
      <figcaption class="trafico-ejes" aria-hidden="true">
        <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
      </figcaption>
    </figure>
  );
}

export default function TraficoIsland({ grupo, variante = 'grafica', titulo, compacto = false }: Props) {
  const [vista, setVista] = useState<TraficoVista | null>(null);
  const [intervalo, setIntervalo] = useState(60_000);
  // Persistencia (fix-www-ttfb-cache-poller): lo ya pintado se conserva.
  // Un solo refresco sin datos no tumba la vista a "Cargando…"; la caída
  // persistente (segundo fallo seguido) sí se muestra.
  const vistaBuena = useRef<TraficoVista | null>(null);
  const fallos = useRef(0);
  const esBuena = (v: TraficoVista | null): v is TraficoVista =>
    !!v && (v.estado === 'ok' || v.estado === 'vacio' || v.estado === 'stale');

  useEffect(() => {
    let cerrado = false;
    let temporizador: ReturnType<typeof setInterval> | null = null;

    const pintarInsignias = (datos: RespuestaPresencia): void => {
      try {
        const insignias = descubrirInsignias(document).filter((i) => i.unidad === grupo);
        aplicarInsignias(insignias, datos);
      } catch {
        /* sin DOM útil: el shell se queda */
      }
    };

    const unaVuelta = async (): Promise<void> => {
      if (cerrado || document.hidden) return;
      try {
        const r = await fetch(`/api/presencia?unidad=${encodeURIComponent(grupo)}`);
        if (!r.ok || cerrado) return;
        const datos = (await r.json()) as RespuestaPresencia;
        if (cerrado) return;
        const v = vistaTrafico(datos, grupo);
        if (esBuena(v)) {
          vistaBuena.current = v;
          fallos.current = 0;
          setVista(v);
          setIntervalo(v.intervaloMs);
        } else if (v && vistaBuena.current && fallos.current === 0) {
          // Primer hueco seguido: se conserva lo pintado (no se toca el estado).
          fallos.current = 1;
        } else if (v) {
          // Sin historia o caída persistente: se muestra lo que llegó.
          fallos.current += 1;
          setVista(v);
          setIntervalo(v.intervaloMs);
        }
        pintarInsignias(datos);
      } catch {
        /* red caída o JSON roto: el shell se queda */
      }
    };

    const alVisible = (): void => {
      if (!cerrado && !document.hidden) void unaVuelta();
    };

    void unaVuelta();
    temporizador = setInterval(() => void unaVuelta(), intervalo);
    document.addEventListener('visibilitychange', alVisible);
    return () => {
      cerrado = true;
      if (temporizador) clearInterval(temporizador);
      document.removeEventListener('visibilitychange', alVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grupo]);

  const estado = vista?.estado ?? 'sin-datos';
  const vacia = vista ? !vista.barras.some((b) => b.cubierto) : false;

  if (variante !== 'grafica') {
    return (
      <div
        class={`trafico${compacto ? ' trafico-compacto' : ''}`}
        data-trafico={grupo}
        data-estado={estado}
        data-intervalo={intervalo}
        data-alto={ALTO}
        data-ancho={ANCHO}
        data-escala={ESCALA}
        aria-busy={vista ? 'false' : 'true'}
      >
        {titulo && <p class="trafico-titulo">{titulo}</p>}
        <p class="trafico-ahora">
          <span class="trafico-punto" aria-hidden="true"></span>
          <strong data-trafico-estado>{vista ? vista.estadoTexto : 'Cargando actividad…'}</strong>
          <span class="trafico-nivel" data-trafico-nivel>
            {vista ? `${vista.nivelTexto}${vista.cuenta ? ` · ${vista.cuenta} adentro` : ''}` : ''}
          </span>
        </p>
        {vista && vacia ? (
          <p class="trafico-vacio" data-trafico-ayuda>{SIGUIENTE}</p>
        ) : (
          <Curva vista={vista} />
        )}
        <p class="trafico-banda" data-trafico-banda>{vista?.bandaTexto ?? ''}</p>
        {vista?.estado === 'sin-respuesta' ? <p class="trafico-ayuda">{SIGUIENTE}</p> : null}
        {(vista?.traficoHoyHoras ?? 0) > 0 ? (
          <p class="trafico-hoy">
            Hoy <strong>{vista?.traficoHoyHoras.toFixed(1)} h</strong> con alguien adentro
          </p>
        ) : null}
        <p class="trafico-edad" data-trafico-edad>{vista?.edad ?? ''}</p>
      </div>
    );
  }

  return (
    <div
      class="trafico trafico-grafica"
      data-trafico={grupo}
      data-estado={estado}
      data-intervalo={intervalo}
      data-alto={ALTO}
      data-ancho={ANCHO}
      data-escala={ESCALA}
      aria-busy={vista ? 'false' : 'true'}
    >
      <p class="trafico-titulo-visible">Gente adentro, hoy por hora</p>
      <div class="trafico-grafica-cuerpo">
        {vista && vacia ? (
          <p class="trafico-vacio" data-trafico-ayuda>{SIGUIENTE}</p>
        ) : (
          <Curva vista={vista} />
        )}
        <div class="trafico-numeros" aria-hidden="true">
          <strong class="trafico-numero-adentro" data-trafico-adentro>{vista?.adentroTexto ?? '—'}</strong>
          <span class="trafico-numero-unidad">adentro</span>
          <span class="trafico-numero-divisor" aria-hidden="true"></span>
          <span class="trafico-numero-capacidad" data-trafico-capacidad>{vista?.capacidadTexto ?? '—'}</span>
          <span class="trafico-numero-unidad">lugares</span>
        </div>
      </div>
      <p class="sr-only" data-trafico-resumen>{vista?.resumenTexto ?? 'Cargando actividad de los mundos…'}</p>
    </div>
  );
}
