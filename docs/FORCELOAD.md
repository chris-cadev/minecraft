# Forceload: carga permanente de chunks

## Propósito

Este documento explica el uso del comando `/forceload`. Usted usa este comando para mantener chunks cargados. Un chunk cargado ejecuta ticks aunque no haya jugadores en el servidor.

NOTA: ASD-STE100 se define para el idioma inglés. Este documento aplica las mismas reglas al español: frases cortas, voz activa, una instrucción por frase y términos constantes.

## Términos

| Término | Significado |
|---|---|
| Chunk | Columna del mundo de 16 x 16 bloques. |
| Tick | Actualización del mundo. El servidor ejecuta 20 ticks por segundo. |
| Forceload | Carga permanente de un chunk. |
| Spawn chunks | Chunks que el servidor mantiene cargados cerca del punto de aparición. |

## Comportamiento actual del servidor

El servidor no se pausa cuando no hay jugadores. La configuración actual es esta:

```
server.properties
  pause-when-empty-seconds=-1

config/paper-world-defaults.yml
  unsupported-settings:
    disable-world-ticking-when-empty: false
    ticking:
      chunks: true
      block-entities: true
```

Los chunks cargados siguen su ciclo normal. Los cultivos crecen. La redstone funciona. Los hornos y los hoppers funcionan.

NOTA: sin jugadores, los mobs no aparecen. Algunas entidades lejanas no ejecutan ticks completos. Los bloques no tienen este límite.

## Requisitos

- Un jugador con permiso de operador, o la consola del servidor.
- Las coordenadas del área.

## Procedimiento: cargar un área

1. Entre al servidor.
2. Vaya al área.
3. Anote las coordenadas. Presione F3. La pantalla muestra X, Y y Z.
4. Ejecute este comando:

   ```
   /forceload add <x1> <z1> <x2> <z2>
   ```

   `<x1> <z1>` es una esquina. `<x2> <z2>` es la esquina opuesta.

5. Verifique la carga:

   ```
   /forceload query
   ```

El comando mantiene cargados todos los chunks entre las dos esquinas.

## Procedimiento: quitar un área

1. Ejecute este comando:

   ```
   /forceload remove <x1> <z1> <x2> <z2>
   ```

2. Para quitar todas las áreas, ejecute este comando:

   ```
   /forceload remove all
   ```

## Procedimiento desde la consola del servidor

1. Envíe el comando a la sesión de tmux:

   ```
   tmux send-keys -t minecraft "forceload add <x1> <z1> <x2> <z2>" C-m
   ```

2. Lea la respuesta en la sesión de tmux.

## Persistencia

El servidor guarda las áreas en los datos del mundo. Las áreas siguen activas después de un reinicio, un redeploy o una restauración de backup.

No repita el comando en cada inicio.

## Costo

Un chunk forceload cuesta recursos como un jugador parado en ese chunk. Cada chunk ocupa memoria y ejecuta ticks.

Regla: cargue solo las áreas necesarias. Una granja pequeña es un buen uso. Un área grande no es un buen uso.

## Alternativa sin comandos

El servidor mantiene cargados los spawn chunks según la configuración de Paper. Si el área está cerca del punto de aparición (0, 47, 0), el área ya funciona sin forceload.

## Límite importante

No existe una configuración que mantenga cargados todos los chunks que visitó un jugador. El área visitada crece sin límite. El costo sería muy alto.

## Verificación

1. Ejecute `/forceload query`.
2. Lea la lista de áreas.
3. Compruebe que el área correcta aparece en la lista.

## Si los cultivos no crecen

1. Verifique el área con `/forceload query`.
2. Verifique que el servidor no se pausa. `pause-when-empty-seconds` debe ser `-1`.
3. Verifique la velocidad de tick aleatorio con `/gamerule randomTickSpeed`. El valor normal es `3`.
4. Revise el registro del servidor. Busque errores.
