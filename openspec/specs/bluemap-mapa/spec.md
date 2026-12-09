# bluemap-mapa Specification

## Purpose

Servir el mapa web del survival (BlueMap) bajo el mismo host público, en la ruta `/mapa`, con render diario nocturno y sin exponer puertos nuevos.

## Requirements

### Requirement: Mapa disponible bajo /mapa del host público
The system SHALL serve the BlueMap web client at path `/mapa/` of `mc.chrislabs.net` through the existing tunnel, proxying to the BlueMap webserver on the MC host.

#### Scenario: Visitante abre el mapa
- **WHEN** un visitante abre `https://mc.chrislabs.net/mapa/`
- **THEN** ve el cliente BlueMap del mundo survival (lista de mapas con overworld) sin salir del host público.

#### Scenario: Ruta raíz del sitio intacta
- **WHEN** un visitante abre `https://mc.chrislabs.net/`
- **THEN** ve el sitio www como antes (el proxy no altera `/` ni sus assets).

### Requirement: Render diario del overworld sin tiempo real
The system SHALL full-render the survival overworld at least once daily during low-traffic hours; live updates between renders are best-effort or disabled.

#### Scenario: Render nocturno completa
- **WHEN** llega la hora programada (ej. 03:00 hora del host)
- **THEN** BlueMap regenera los tiles del overworld dentro del radio configurado y `/mapa/` muestra el estado nuevo al terminar.

### Requirement: Alcance acotado y puerto interno
The system SHALL render only the survival overworld within the configured radius in v1 and bind the BlueMap webserver to loopback on the MC host (no public port).

#### Scenario: Nether fuera de v1
- **WHEN** un visitante lista los mapas en `/mapa/`
- **THEN** solo el overworld está garantizado; Nether/End pueden no existir.

#### Scenario: Sin puerto público directo
- **WHEN** se inspeccionan los puertos publicados del host Docker y del MC host
- **THEN** no hay puerto público nuevo para BlueMap: solo es alcanzable vía el proxy `/mapa/`.
