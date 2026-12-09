# Proposal

## Why

El copy de `www/` usa marcas típicas de borrador de IA (raya larga `—` como comodín en títulos, estados y listas, más conectores y adjetivos de catálogo) que hacen que el sitio se lea como pegado de un chatbot. Eso rompe la voz tijuanense casual y de grupo (`te ayudamos`, `banda`, `tranqui`) ya acordada y baja la confianza justo donde pedimos nick, acceso y donaciones. Limpiarlo ahora evita que cada página nueva copie el mismo patrón.

## What Changes

- Auditar todo el copy visible de `www/src` (páginas `.astro`, componentes, formularios, estados, títulos `<title>`, mensajes API visibles) y quitar marcas de IA sin cambiar el significado ni la voz Tijuana.
- Reglas de reemplazo aplicadas en todo el sitio:
  - Raya larga `—` / semirraya `–` en copy visible → coma, punto, dos puntos o paréntesis según función; se conserva solo `–`/`-` en rangos (`1–2 semanas`, `3–16`) y `—` nunca como comodín de pausa. Excepción: `—` como placeholder de dato vacío en tablas admin (`s.motivo || '—'`).
  - Estructuras delatoras → reescritura: `No solo… sino también` (usar `y` / dos frases), cierres `En resumen / En conclusión`, arranques `En el mundo actual / En la era digital`, `Cabe destacar / Es importante tener en cuenta`, `Sin lugar a dudas`.
  - Verbos comodín → verbo concreto: `fomentar, potenciar, optimizar, impulsar, abordar, profundizar, explorar, descubrir, desbloquear` → `mejorar, subir, explicar, ver, abrir, empezar`.
  - Adjetivos de catálogo → dato o nada: `crucial, fundamental, clave, esencial, robusto, integral, innovador, vibrante, fluido, holístico`.
  - Conectores al inicio de cada frase (`Además, Asimismo, Por otro lado, Sin embargo, No obstante`) → quitar o unir frases; máximo un conector por bloque.
  - Formato chatbot → formato del sitio: quitar `**Etiqueta:** valor` al inicio de cada viñeta, emojis como viñetas, restos de conversación (`¡Claro! Aquí tienes…`, `¿Quieres que lo amplíe?`).
  - Tríadas rítmicas (`eficiente, sostenible e innovador`) → quedarse con 1–2 elementos o poner ejemplo concreto.
- Mantener glosario y voz existentes (`nick`, `mundos`, `Pedir acceso`, `aviso en Discord`, `contraseña`; tuteo + `nosotros`, marcas `arre, compa, banda, tranqui`) — este cambio no retoca tono ni palabras, solo quita las muletillas de IA.
- Agregar verificación por `grep` (rayas + lista de frases) para que no regresen.

## Capabilities

### New Capabilities
- Ninguna como capacidad aislada — el comportamiento vive dentro del sitio existente.

### Modified Capabilities
- `www-site`: el copy público SHALL leerse humano y tijuanense, sin marcas de IA (rayas comodín, estructuras, verbos/adjetivos comodín, formato chatbot). Es cambio de comportamiento visible, no solo refactor.

## Impact

- Afecta solo `www/src` (copy `.astro`, títulos, estados vacíos, mensajes de error/éxito visibles). Sin cambios de API, DB, rutas ni estilos visuales salvo puntuación.
- Riesgo bajo: cambios de texto pueden romper snapshots/tests que asertan strings exactos — se actualizan en el mismo cambio.
- Fuera de alcance: `server/` (textos in-game), `docs/`, comentarios de código y placeholders admin `—`.
