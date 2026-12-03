// Isla de la barra de cooperacha (cambio www-preact-lazy).
// SSR pinta el shell (estado null, cero-DB); al estar idle el navegador pide
// /api/donaciones/resumen y pinta barra + lista. Misma estructura y clases
// que el shell para no mover el layout al hidratar.
import { useEffect, useState } from 'preact/hooks';
import '../styles/donar-barra.css';
import { vistaDonar, type DonarVista, type ResumenJson } from '../lib/donar-vista.ts';

export default function DonarIsland() {
  const [vista, setVista] = useState<DonarVista | null>(null);

  useEffect(() => {
    let cerrado = false;
    (async () => {
      try {
        const r = await fetch('/api/donaciones/resumen');
        if (!r.ok || cerrado) return;
        const json = (await r.json()) as ResumenJson;
        if (!cerrado) setVista(vistaDonar(json));
      } catch {
        /* red caída o JSON roto: el shell se queda */
      }
    })();
    return () => {
      cerrado = true;
    };
  }, []);

  if (!vista) {
    return (
      <div class="barra-wrap" data-donar-resumen aria-busy="true" aria-label="Cargando cooperacha del mes">
        <div class="barra" role="progressbar" aria-label="Cargando recaudado…">
          <div class="relleno relleno-fantasma"></div>
        </div>
        <p class="barra-estado">Cargando cooperacha…</p>
      </div>
    );
  }

  return (
    <div class="barra-wrap" data-donar-resumen aria-busy="false">
      <div
        class="barra"
        role="progressbar"
        aria-valuenow={vista.recaudado}
        aria-valuemin="0"
        aria-valuemax={vista.meta}
        aria-label={`Recaudado ${vista.recaudado} de ${vista.meta}`}
      >
        <div class="relleno" style={`width:${vista.porcentaje}%`}></div>
      </div>
      <p class="barra-estado">{vista.estadoTexto}</p>
      {vista.donadores.length > 0 && (
        <ul class="fila-donadores">
          {vista.donadores.map((d) => (
            <li title={d.titulo}>
              <img
                src={d.cara}
                onError="this.onerror=null;this.src='https://minotar.net/helm/MHF_Steve/64.png'"
                width="32"
                height="32"
                loading="lazy"
                decoding="async"
                alt={`Cara de ${d.nick}`}
              />
              {d.monto !== null ? <span class="donador-monto">${d.monto}</span> : <span class="sr-only">donó</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
