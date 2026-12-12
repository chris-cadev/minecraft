# Spec Delta

## ADDED Requirements

### Requirement: Soporte de MC_VERSION declarado por sensibilidad del plugin
El sistema SHALL exigir un build del plugin que declare soporte para el `MC_VERSION` del server en cada plugin acoplado a la versión de Minecraft (mundo/protocolo: WorldEdit, WorldGuard, BlockProt, PacketEvents, BlueMap, Geyser/Floodgate), y SHALL aceptar un build sin esa declaración solo mediante override explícito por plugin para los de API pura.

#### Scenario: Plugin acoplado sin build para la versión bloquea
- **WHEN** se ejecuta deploy con un `MC_VERSION` nuevo y un plugin acoplado a la versión no tiene ningún build que lo declare
- **THEN** deploy falla antes de sincronizar, nombrando el plugin y la versión, y ningún jar sin soporte llega a la instancia

#### Scenario: Override declarado para plugin de API pura
- **WHEN** un plugin de API pura está nombrado en el override explícito con un build probado
- **THEN** deploy resuelve ese build aunque declare una versión de Minecraft anterior y registra la versión aceptada en el marker

#### Scenario: Build con soporte nuevo prefiere pin actualizado
- **WHEN** el plugin pineado ya publica un build que declara el `MC_VERSION` nuevo
- **THEN** el pin se sube a ese build y no se usa override
