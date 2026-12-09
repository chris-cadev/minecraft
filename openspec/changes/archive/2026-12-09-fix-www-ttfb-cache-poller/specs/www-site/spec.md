# Spec: www-site — TTFB del landing (delta)

## ADDED Requirements

### Requirement: Landing anónimo servido desde edge-cache

El sistema SHALL servir `GET /` sin query con `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` (ya implementado en `src/middleware.ts`) Y con una Cache Rule en Cloudflare que haga elegible ese HTML para caché de edge, de modo que el visitante frío tras silencio reciba el snapshot sin esperar el SSR de origen.

#### Scenario: Visitante frío recibe snapshot del edge

- **WHEN** un visitante anónimo abre `https://mc.chrislabs.net/` tras >5 min sin tráfico
- **THEN** el TTFB es < 1s y la respuesta trae `cf-cache-status: HIT` o `STALE`, con el contenido del snapshot anónimo vigente.

#### Scenario: Query de error nunca se cachea

- **WHEN** un visitante abre `/?error=nombre#whitelist` (refleja nick/contacto del intento)
- **THEN** la respuesta trae `Cache-Control: private, no-store` y `cf-cache-status: DYNAMIC`, sin filtrar datos de un visitante a otro.

### Requirement: SSR del landing no bloqueado por el sondeo de presencia

El sistema SHALL mantener el TTFB de origen de `GET /` por debajo de 1s en p50 aun con el escritor de presencia activo (`PRESENCIA_WRITER=1`): el tick de sondeo/rollup/aprendizaje no SHALL bloquear el render del request en el event loop de Node.

#### Scenario: Tick de presencia concurrente con visita

- **WHEN** el poller sondea mundos inalcanzables (timeouts) mientras un visitante abre `/`
- **THEN** el origen responde `/` en < 1s (p50) y la página sigue 200 con el shell de tráfico neutro (hidratación por la isla).

### Requirement: Estado de servidores en isla persistente con sondeo por loopback

El sistema SHALL pintar el estado vivo de cada mundo en una isla (`client:visible`)
que conserva lo ya cargado: una vez que un badge/curva muestra datos, los refrescos
de fondo (`/api/presencia`) actualizan en sitio sin revertir a "Cargando estado…"
ni parpadear a "Sin respuesta" por un solo tick fallido. Y el objetivo del sondeo
SHALL ser configurable por entorno (`PRESENCIA_SONDEO`: mapa `backend → host`;
vacío = `host` de `SERVERS_JSON` como hoy): en labserv001 apunta a las URLs
playit jaladas desde localhost, pero el código no SHALL asumir localhost nunca.
El resultado se persiste en SQLite (mismo esquema de hoy: `presencia_samples` y
rollups); la isla lee de ese persistido.

#### Scenario: Estado persistente tras cargar

- **WHEN** la isla ya pintó "En línea · 3/20" y llega un refresco de fondo sin datos o con un hueco aislado
- **THEN** el badge conserva "En línea · 3/20" (o su última medición con edad) en vez de volver a "Cargando…" o a "Sin respuesta".

#### Scenario: Sondeo vía playit configurable, con persistido en SQLite

- **WHEN** el worker de fondo sondea un mundo
- **THEN** resuelve el objetivo desde `PRESENCIA_SONDEO` (mapa `backend → host`) con fallback al `host` de `SERVERS_JSON`, hace curl a esa URL y escribe el resultado en SQLite (`presencia_samples`, mismo esquema que hoy); la isla lee de ese persistido, así lo ya cargado permanece aunque un tick falle.

#### Scenario: Sin dependencia de localhost quemada

- **WHEN** `PRESENCIA_SONDEO` está vacío o el deploy corre en otro host
- **THEN** el sondeo usa los `host` de `SERVERS_JSON` exactamente como hoy, sin asumir loopback ni playit.

#### Scenario: Sondeo con timeout acotado

- **WHEN** un mundo Bedrock no responde RakNet ni TCP
- **THEN** el sondeo de esa unidad resuelve en ≤ 3s y registra hueco (`online = NULL`, baja cobertura), nunca un falso cero.
