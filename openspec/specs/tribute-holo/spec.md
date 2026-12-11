# tribute-holo Specification

## Purpose

El holograma personal del tributo debe verse siempre: aunque haya bloques entre el viewer y el punto ideal, el holo se reubica al aire libre visible en vez de quedar tapado.

## Requirements

### Requirement: Holo reubicado ante bloqueo
El sistema SHALL lanzar un rayo desde los ojos del viewer en su direccion de mirada hasta `holo-distance`; si el rayo pega en bloque, el holo se SHALL colocar en el aire libre justo delante de la cara impactada (minimo 0.5 bloques de separacion). Si no hay bloqueo, el holo queda a `holo-distance` como hoy.

#### Scenario: Pared en medio
- **WHEN** el viewer mira a una pared a 2 bloques al morir alguien
- **THEN** su holo aparece flotando delante de la pared (a ~2 bloques), no adentro del bloque.

#### Scenario: Sin bloqueo
- **WHEN** no hay bloques hasta `holo-distance` en la direccion de mirada
- **THEN** el holo aparece a `holo-distance` exactos, como hoy.

### Requirement: Distancia maxima configurable
`holo-distance` SHALL interpretarse como distancia MAXIMA en bloques (default 4, tunable): el holo nunca queda mas lejos, pero puede quedar mas cerca si un bloque lo exige.

#### Scenario: Pasillo estrecho
- **WHEN** el viewer esta en un pasillo de 1 bloque de ancho
- **THEN** su holo aparece al alcance visible mas cercano, no tapado dentro de la pared.

### Requirement: Sin cambios al resto del tributo
El anti-bloqueo SHALL aplicarse solo a la posicion del holo personal; chat, canon local, cola FIFO, filtro superficie/End, permiso `mxtributes.see` y auto-borrado 12s SHALL comportarse igual que hoy.

#### Scenario: Viewer en cueva
- **WHEN** el viewer esta bajo techo al morir alguien
- **THEN** sigue sin recibir holo (solo chat), como hoy: el anti-bloqueo no crea holos para no-viewers.
