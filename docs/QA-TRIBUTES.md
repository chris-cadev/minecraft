# QA Tributos — runbook de verificación diferida

Aceptados pendientes de prueba en vivo el 2026-12-11 (tasks 3.2, 3.3, 4.3 de
`add-tributes-sky-hologram`). Estructura Diátaxis: cada procedimiento es un
**how-to** (pasos para una meta), el anexo final es **referencia** (comandos y
patrones exactos). La **explicación** de por qué existe cada check va en una
línea antes de sus pasos.

> Estado real al aceptar: cañón local verificado en Java (se oye cerca, no
> lejos); toggle `mxtributes.see` implementado pero sin probar (ocupa op);
> Bedrock sin probar (clientes de la prueba del 11-dic no confirmados);
> cueva verificada (bajo techo = solo chat); Nether/End sin probar.

## Precondiciones (todas las pruebas)

1. Servidor survival arriba con el build actual (`/mxtributes status` → `DH=si`).
2. Dos cuentas Java en superficie a cielo abierto (A = observador, B = víctima).
3. Acceso a consola (tmux `minecraft`) o RCON para `kill`, `tp`, `time`.
4. Para 3.2: un op con LuckPerms. Para 3.3: una cuenta Bedrock por Geyser.
5. Para 4.3: acceso a Nether y End.

## How-to 1 — Toggle de permiso (3.2)

Por qué: `mxtributes.see` es el interruptor para jugadores que no quieran el
holo; si falla, ven un holo que no pidieron (o nadie lo ve).

1. Con A y B juntos en superficie, quita el permiso a B:
   `lp user B permission set mxtributes.see false`.
2. Mata a B por consola: `kill B`.
3. Confirma en B: llega el chat pero NO ve holo.
4. Restaura: `lp user B permission set mxtributes.see true`.
5. Mata a B otra vez y confirma que vuelve a ver su holo enfrente.

## How-to 2 — Bedrock por Geyser (3.3)

Por qué: Geyser traduce entidades display de forma distinta; el item head 3D
y el texto pueden comportarse diferente que en Java.

1. Entra con la cuenta Bedrock y ponla en superficie a cielo abierto.
2. Mata a B (Java) por consola.
3. Confirma en Bedrock: llega el chat en español.
4. Mira al frente: reporta si el holo (cabeza + 2 líneas) se ve o se pierde
   en la niebla a 4 bloques. Si no se ve, el chat igual debe llegar.
5. Repite con la Bedrock como víctima: muere, reaparece, confirma que su
   holo personal la sigue al punto de reaparición 12s.

## How-to 3 — Smoke Nether/End (4.3)

Por qué: el filtro promete holo solo en superficie overworld + End; un holo
en Nether sería evidencia de filtro roto.

1. Lleva a A al Nether (bajo techo o no, da igual). Mata a B en superficie.
2. Confirma en A: llega el chat pero NO ve holo.
3. Lleva a A al End. Mata a B en superficie.
4. Confirma en A: SÍ ve su holo enfrente 12s.
5. Revisa el log: `grep -a 'MxTributes:Holo\|ERROR' logs/latest.log` debe
   traer cero líneas (el `Tributo para ...` en INFO es normal).

## Referencia

- Comandos consola: `kill <jugador>`, `tp <jugador> <destino>`,
  `time set day` (de noche nadie recibe holo: sin luz de cielo el filtro
  excluye a todos — por diseño), `data get entity <jugador> Pos`.
- LuckPerms: `lp user <jugador> permission set mxtributes.see false|true`.
- Log sano: líneas `Tributo para X: N/N holos personales` en INFO, cero
  `MxTributes:Holo` en WARN, cero stacktraces tras cada kill.
- Config relevante: `holo-distance` (máximo, default 4), `holo-duration-seconds`
  (12), `sound-*` (canon local `MASTER 1.0/0.5`), `queue-cap` (5).
- Rollback del micro: ver fila MxTributes en `docs/RUNBOOK.md`.
