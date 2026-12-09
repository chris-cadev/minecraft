# Design

## Context

- `Tutorial.astro` ya renderiza `Foto 1A/1E` (web) y Paso 4 (ventana/chat) como `<img loading="lazy" width height>` dentro de `figure.captura`; los 7 huecos launcher/in-game usan `.captura-marco` (ver `guias.css`).
- Root aporta 5 PNG: por MD5, `15-38-38 ≡ paso4-registro-ventana.png` y `15-39-51 ≡ paso4-registro-chat.png` (ya publicados); quedan 3 nuevos de 2534×1384 (≈ 2.6–3.2 MB c/u) para 3A/3B/3C. Ver `proposal.md` para el porqué.
- `capturas.mjs` solo regenera 1A/1E vía Playwright; el Paso 3 es aporte manual y su comentario de cabecera aún lista 3A–3D como pendientes.

## Goals / Non-Goals

- Goals: mapear cada PNG nuevo a su slot (3A = `17-57-24`, 3B = `17-58-12`, 3C = `18-00-12`), publicar copias sanitizadas en `public/capturas/paso3-*.png`, y dejar 1B/1C/1D/3D con placeholder.
- Non-Goals: no re-fotografiar 1B/1C/1D/3D en este change; no tocar Paso 1/2/4 ni el formulario; no cambiar el pipeline de `capturas.mjs` (solo su comentario).

## Decisions

1. **Copiar verbatim + conservar originales en root** (decisión del usuario).
   - Nombres: `paso3-menu-multijugador.png` (3A), `paso3-anadir-servidor.png` (3B), `paso3-pegar-direccion.png` (3C).
   - Alternativa descartada: mover y borrar root — el usuario pidió conservarlos como respaldo.
2. **Sanitizar solo la copia 3C, no el original.**
   - Recortar la notificación de SO (esquina superior derecha) y tapar `stallion-hard.tun.ply.gg` con una dirección de ejemplo o difuminado, porque el copy del tutorial dice que la dirección real llega por privado/Discord y publicar un túnel real filtra infraestructura.
   - Alternativa descartada: publicar tal cual — expone un dominio operativo y contradice el aviso "No compartas la dirección fuera del grupo".
   - Herramienta: edición puntual con cualquier editor (GIMP/ffmpeg crop + caja opaca); el original en root queda intacto como evidencia.
3. **Conservar las flechas rojas de 3A/3B/3C.**
   - Son anotaciones del aporte que guían ("pulsa aquí"); rehacerlas queda fuera de alcance.
4. **`<img>` con `width="2534" height="1384" loading="lazy"` y `alt` en español**, mismo patrón que 1A/1E/4A/4B. No se reescala en este change para respetar "usar los screenshots tal cual"; la optimización de peso se deja como seguimiento explícito.
5. **Actualizar solo el comentario de `capturas.mjs`** (lista de huecos manuales vs. pendientes), sin tocar su lógica Playwright.

## Risks / Trade-offs

- [Peso +9 MB en `public/capturas/`] → Mitigación: `loading="lazy"` ya evita descarga inicial; se propone tarea de seguimiento (redimensionar a 1920 u optimizar con oxipng) fuera de este change.
- [Dirección real visible si se olvida sanitizar] → Mitigación: tarea explícita de sanitización con verificación visual antes de commitear; el check de revisión incluye buscar `tun.ply.gg` en el PNG publicado.
- [Dimensiones 2534×1384 vs. 1920×1080 del resto] → Mitigación: declarar dimensiones reales evita CLS; el CSS (`.captura img{width:100%}`) ya las adapta al contenedor.
- [Divergencia con el change anterior no sincronizado] → Mitigación: esta delta declara que el alcance de placeholders se reduce de 7 a 4 slots; al archivar/sincronizar, esta versión prevalece.

## Migration Plan

1. Añadir los 3 PNG sanitizados a `public/capturas/`.
2. Editar `Tutorial.astro` (3 figures de 3A/3B/3C) y el comentario de `capturas.mjs`.
3. `bun run build` / `astro check` en `www/` + revisión visual de Paso 3.
4. Rollback: revertir el commit restaura los placeholders (cambio puramente estático).

## Open Questions

- Ninguna que bloquee: la optimización de peso (WebP/1920px) queda como change de seguimiento si el usuario la pide.
