# Design

## Context

Ver `proposal.md` (Why). Estado actual que condiciona el enfoque:

- **Datos:** `SERVERS_JSON` → `loadServidores()` (`www/src/lib/servidores.ts`) → `index.astro` → `ServerGrid.astro` (agrupa por backend). `ServidorCfg` ya trae `host: string` y `port: number`; la fila solo recibe `direccion = host:puerto` (servidores.ts:68, puerto siempre explícito a propósito). `host` vacío = IP por mensaje privado.
- **Fila hoy** (`ServerGrid.astro:138-196`): `etiqueta` | `code.direccion-chip` (`user-select:all`) | `span.punto-viva` (badge live por backend) | `button.btn-copiar` (solo icono, `margin-left:auto`, `data-copiar={direccion}`, `aria-label` "Copiar dirección de …"). Handler único `[data-copiar]` (línea 227) con fallback `execCommand`, anuncio `sr-only` por botón y evento Umami `server-copiar` (edition/backend/result).
- **Gráfica hoy:** `Trafico.astro` solo se monta en `ServerGrid.astro:122` con `variante="grafica"`; `trafico.css:5` limita `.trafico{max-width:52ch}` para **todas** las variantes. El SVG ya estira (`width="100%"`, `preserveAspectRatio="none"`), `.trafico-numeros` es `flex:none` a la derecha y `@media(max-width:480px)` apila el cuerpo.
- **Tests:** `www/test/mundos.test.mjs` (Chromium real vía `test/fixtures.mjs`, CDP) asume el chip combinado: `html.includes('surv-java.example:25565')`, `cuenta('data-copiar=') === 4`, `>host:puerto<` una sola vez, y mide `.btn-copiar`/`.direccion-chip` a 390px. Es el único test que toca estos selectores.
- **Docs:** `www/README.md` (fila 18 de la tabla de paridad, bloque "Estado en vivo", sección "Tráfico de los mundos"). El mockup de referencia está congelado: todo desvío se documenta en el README (esta sección ya tiene desvío documentado).

## Goals / Non-Goals

**Goals:**
- Copiar IP y puerto por campo desde la misma fila, sin romper la mejora progresiva (sin JS se selecciona a mano), la accesibilidad (nombre accesible por botón, anuncio `sr-only`, objetivo 44px) ni el layout a 390px.
- Gráfica de actividad a todo el ancho del bloque del mundo sin alterar las otras variantes del widget.
- Suite de UI verde con aserciones actualizadas al nuevo contrato visible (IP/puerto por separado).

**Non-Goals:**
- Botón de copiado combinado `host:puerto` (decisión explícita del usuario: solo copia por campo).
- Cambiar el sondeo de presencia, los estados del widget de tráfico o el formato de `SERVERS_JSON`.
- Re-diseñar la fila (tabs, descripciones por mundo, tokens nuevos) ni editar el mockup congelado.
- Limpiar `EntradaRapida.astro` (huérfano desde `flatten-server-address-rows`) ni el escenario obsoleto `Mundo tab switch tracked`.

## Decisions

1. **Dos campos etiquetados en la misma fila, cada uno con su botón.** Estructura: `etiqueta` → grupo de campos (chip `IP` + botón copiar, chip `Puerto` + botón copiar) → `punto-viva` al final con `margin-left:auto`, de modo que el grupo de campos quede a la derecha en desktop y la fila siga envolviendo a 390px. Chips con `user-select:all` como hoy; `aria-label` por botón ("Copiar IP de Java" / "Copiar puerto de Java"). Alternativas descartadas: fila separada por campo (rompe "una fila por dirección" y multiplica el scroll en móvil) y tarjeta con campos apilados (más altura por mundo).
2. **Sin copiado combinado** (decisión del usuario). Trade-off asumido: Java con puerto no por defecto teclea `:puerto` a mano en el campo Dirección; el copy del Paso 3 y `/support` lo explica (Bedrock tiene campo Puerto aparte). Alternativa descartada: tercer botón "Copiar todo".
3. **Valores crudos por campo:** la IP se copia sin esquema ni barra (`surv-java.example`), el puerto como número (`25565`, sin los dos puntos) para pegarlo tal cual en el campo Puerto de Bedrock. El puerto sigue **siempre visible**, también con puerto por defecto (regla existente: "puerto siempre explícito en lo visible").
4. **`servidores.ts` sin cambios de formato:** `direccion` se conserva para usos combinados (`bonito.astro`); `ServerGrid` gana `host`/`port` en `EntradaServidor` y `Servidor` (el objeto de `loadServidores` ya los trae; solo hay que declararlos en la interfaz y mapearlos en el agrupado).
5. **Ancho de la gráfica por variante:** `.trafico-grafica` levanta el tope (`max-width:none`), dejando `52ch` en `.trafico` para las variantes `completa`/`compacto` (reutilizables en laterales angostos). Alternativa descartada: quitar el `max-width` base, que cambiaría la variante `completa`.
6. **Evento `server-copiar` con `campo`:** se agrega `campo: 'ip' | 'puerto'` al payload existente (edition/backend/result); nunca valores de red.

## Risks / Trade-offs

- [mundos.test.mjs asume `host:puerto` visible y 4 botones] → actualizar aserciones: host visible una vez por fila, puerto visible (puede repetirse entre mundos: `25565` en dos filas), `data-copiar=` × 8, y copiado probado por campo (IP y puerto por separado); la medición a 390px se mantiene sobre los dos chips y los dos botones.
- [Jugador Java con puerto no por defecto pega solo la IP y no conecta] → el copy del Paso 3 y `/support` dice cómo va el `:puerto` en Dirección; el puerto queda siempre a la vista en la fila.
- [Fila a 390px con dos chips + dos botones] → la fila ya usa `flex-wrap` y los botones conservan 44px; se verifica con la medición existente (sin scroll horizontal, chips sin cortar).
- [Curva estirada en pantallas muy anchas] → el bloque se acota al `--ancho` del contenedor (1120px), que es el tope real; `preserveAspectRatio="none"` ya estiraba la curva al 100%.
- [Copy contradictoria en `/support` ("incluye `host:puerto` tal cual")] → se actualiza en este mismo change (tarea de copy) para no dejar dos mecanismos descritos a la vez (spec `www-wording`: "IP pública vs privada explícita").
- [Escenario obsoleto `Mundo tab switch tracked` en `www-analytics-events` (no hay tabs desde `flatten-server-address-rows`)] → se conserva sin cambios; fuera de alcance, consta aquí.

## Migration Plan

Deploy normal (`mise run www:build|push|deploy`): sin APIs ni datos nuevos. Rollback = revert del change y redeploy. Nada toca el servidor de juego.

## Open Questions

Ninguna.
