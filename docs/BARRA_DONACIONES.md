# Barra de donaciones mensual (especificación, sin implementar)

Objetivo: que la página impulse donaciones por sí sola con prueba social y transparencia. Solo documento de diseño para implementar después. Costos base en `COSTOS_DONACIONES.md` (solo stack MC: 32W central, ~$103/mes, meta $200/mes = 4 apoyos de $50, que cubren luz + internet del admin + comisiones).

## 1. Ubicación en el website

`www/src/pages/index.astro` actual: `Hero > ServerGrid > Discord > Tutorial > ...`

Propuesta:

- Nueva sección `<Donaciones />` con `id="donaciones"` entre `ServerGrid` y `Discord`. Es el punto de mayor intención (ya vieron los mundos, antes de irse a Discord).
- Link secundario en `Hero.astro` (`acciones`): `Ver meta del mes → #donaciones`. Sin sticky header por ahora para no ensuciar la guía privada.
- No en `/admin`. El admin solo registra, lo público solo lee.

## 2. Qué muestra (público)

1. Título: `Luz del server — mes YYYY-MM`
2. Barra: `recaudado / meta` con % y estado:
   - Vacío: `Aún $0 de $200 (0 de 4 apoyos) — sé el primero`
   - Parcial: `$X de $200 (Y% — N de 4 apoyos) — faltan $Z`
   - Completo: `Meta cubierta — gracias, todo prendido`
3. Lista donadores del mes (máx 10, orden reciente):
   - `nick + $monto + mensaje corto (opcional, 80 car.) + fecha`
   - Si el donador no quiere monto público: mostrar `nick + donó` sin monto (opt-in).
   - Sin apellidos, sin contacto, sin comprobantes. Solo lo que el donador autorice.
4. CTA: botón `Donar con Stripe` (Payment Link `STRIPE_DONATE_URL`, ver «Donaciones vía Stripe» en `www/README.md`) + nota `Voluntario, sin ventajas en juego. Solo cosmético: rol Discord.` Quien prefiera SPEI/OXXO directo pide los datos por Discord (la CLABE nunca se publica).
5. Link `Ver costos` → `docs/COSTOS_DONACIONES.md` resumido en 1 línea: `32W medidos, ~23 kWh/mes`.

Psicología aplicada: meta concreta mensual (no anual), barra visible, nombres reales, mensaje corto, urgencia de mes en curso, agradecimiento público inmediato.

## 3. Fuente de datos (propuesta v1 → v2)

V1 manual (arrancar ya, sin código):
- Env en compose: `DONACIONES_META=200`, `DONACIONES_MES=2026-11`, `DONACIONES_JSON='[{"nick":"...","monto":50,"msg":"..."}]'`
- Componente lee env por request como `SERVERS_JSON`. Cero migración, editas y redeploy.

V2 admin (cuando duela lo manual):
- Tabla `donations` en el mismo SQLite (`DB_PATH`, WAL):
  `id, nick TEXT, monto REAL, mes TEXT YYYY-MM, mensaje TEXT, visible INT 0/1, created_at`
- `src/lib/donaciones.ts`: `sumMes(mes)`, `listMes(mes, limit)`.
- Registro en `/admin/` (form interno, Basic Auth existente) + `POST /api/admin/donacion`.
- Lo público sigue siendo solo lectura SSR, igual que whitelist.

## 4. Flujo mensual

1. Día 1: abrir mes (`YYYY-MM`), meta $200 (4 apoyos de $50), recaudado $0.
2. Al donar: verificas en el Dashboard de Stripe → registras nick/monto/mes → aparece en la barra en el siguiente deploy (v1) o al instante (v2).
3. Cierre: si sobra, se arrastra al mes siguiente y se publica `+$X del mes anterior`. Si falta, tú cubres y se publica `faltaron $X`.
4. Publicar comprobante CFE 1 vez (tachando datos sensibles) para confianza.

## 5. Textos listos

- Meta: `Luz + internet SMP+CMP noviembre: $___ / $200 (N de 4 apoyos de $50)`
- Vacío: `Nadie ha donado este mes. Con 4 compas de $50 se cubre la luz y el internet que mantienen los 2 servers prendidos 24/7.`
- Lleno: `Meta cubierta. El SMP+CMP siguen 24/7 sin colas. Gracias.`

## 6. Qué NO hacer

- No pay-to-win por donar (EULA Mojang + comunidad). Solo rol `Héroe del Server` y gracias.
- No publicar IPs, contactos, comprobantes bancarios ni montos sin permiso.
- No bloquear acceso por no donar. La barra es cooperacha, no peaje.
- No mezclar con otros costos (k3s/docker/mpv fuera de alcance — ver `COSTOS_DONACIONES.md` § alcance).

## 7. Implementación futura (no hacer ahora)

- `www/src/components/Donaciones.astro` + estilos por componente (igual que `ServerGrid.astro`).
- `www/src/lib/donaciones.ts` + tests `node --test` (suma por mes, filtro visible, escape HTML).
- Probar sin JS (barra y lista legibles), con JS solo para copiar datos de donación.
- `PUBLIC_ONLY=1` debe seguir mostrando la barra; `/admin` queda interno.
