# Tasks

## 1. Raycast anti-bloqueo en posicion del holo

- [x] 1.1 Agregar raycast en `frontOf()` (`rayTraceBlocks` hasta `holo-distance`; si pega, colocar en aire delante de la cara con +0.5Y) y verificar con test que pared a 2 bloques reubica a ~2 y sin bloqueo queda a 4.
- [x] 1.2 Aclarar en `config.yml` que `holo-distance` es distancia MAXIMA y verificar que el default sigue 4.

## 2. Verificacion en vivo + docs

- [x] 2.1 Probar en vivo con pared a 2 bloques (holo flotando delante, no adentro) y con pasillo estrecho, y verificar 12s + auto-borrado sin fantasmas (somerice__: visible cerquita + cabeza/texto + desaparece a 12s, todo si).
- [x] 2.2 Actualizar requisito de posicion personal en artefactos de `add-tributes-sky-hologram` (anti-bloqueo) y verificar `openspec validate --change add-holo-always-visible` pasa.
