# Design

## Context

Servidor Paper 26.3 con SimpleTP (provee `/rtp`), LuckPerms, WorldGuard y BlockProt. No hay plugin de carteles instalado. Ver proposal.md para motivación. Requisitos en `specs/rtp-sign/spec.md`.

## Goals / Non-Goals

**Goals:**
- Pareja de carteles vanilla apilados (B): superior narrativo + inferior con `click_event run_command:/rtp`, cero jars nuevos.
- Permiso y protección verificados en spawn; cooldown SimpleTP ~30s para evitar picos de búsqueda de chunks.

**Non-Goals:**
- No cambiar el motor RTP (seguir con SimpleTP).
- No carteles multi-mundo ni GUI.

## Decisions

- **Vanilla `front_text.messages` con JSON `click_event` sobre plugin (SignManager/DyRTP):** cero mantenimiento y ejecuta con permisos del jugador, respeta cooldown de SimpleTP. Alternativa plugin descartada por añadir dependencia solo para 1 cartel.
- **Formato click en Paper 26.3:** `click_event:{action:"run_command",command:"/rtp"}` — el formato viejo con `value:` lo rechaza el servidor (`No key command in MapLike`).
- **Flag `allow_op_features`:** en 26.3 los carteles lo traen en `false` y el juego bloquea los clicks con "click actions are disabled for this sign". Hay que activar con `data merge block <x> <y> <z> {allow_op_features:true}`. Los comandos corren con nivel de permiso 2 como el jugador que clickea.
- **Protección doble WG región spawn + BlockProt:** WG evita rotura general; BlockProt fija lock de ambos carteles si alguien intenta editarlos.
- **Textos cortos por límite de 4 líneas:** frase larga de aventura va en el cartel superior + hover del inferior; el inferior lleva CTA directo `[ CLICK AQUI ]`. Textos propuestos — superior: `¿Listo para la / aventura? / El survival aleatorio / te espera...` / inferior: `~~~~~~~~~~~~~ / [ CLICK AQUI ] / survival / aleatorio` con hover `Da click para iniciar tu survival aleatorio`.

## Risks / Trade-offs

- [Coordenadas/facing erróneos en `setblock`] → Mitigación: usar cartel existente + `data modify`, verificar facing con F3 antes de fijar comando final.
- [Jugadores Bedrock/Geyser no ven hover] → Mitigación: texto de línea 2 autoexplicativo ("Click = RTP"), no depender solo del hover.
- [JSON con tildes rompe el comando] → Mitigación: probar primero sin tildes/ñ, luego versión con unicode escapado.

## Migration Plan

- Deploy: OP ejecuta `data modify` in-game en ambos carteles, verifica click con cuenta no-OP, protege región.
- Rollback: romper los carteles o `setblock air`; sin rastro en configs.
