# Spec Delta

## ADDED Requirements

### Requirement: Progreso visible en fase de detección

Durante el análisis de silencios y congelados el sistema SHALL emitir a stderr líneas `progreso:` con la fase y el porcentaje, de modo que CLI y TUI muestren avance sin esperar al encode.

#### Scenario: Dry-run y corrida real reportan detección
- **WHEN** se corre `process.py` (con o sin `--dry-run`) sobre un raw
- **THEN** stderr contiene líneas `progreso: detectando silencios N%` y `progreso: detectando congelados N%` con N creciendo de 0 a 100 por fase

#### Scenario: TUI muestra fase sin cambiar protocolo
- **WHEN** la TUI ejecuta el pipeline desde `Preparar raw`
- **THEN** la pantalla de análisis muestra el texto de fase recibido (ya filtra por prefijo `progreso:`) y el encode sigue mostrando `progreso: N%` como antes

#### Scenario: Detección no altera resultados
- **WHEN** se corre con progreso activado
- **THEN** el EDL (cortes, keeps, ratio) es idéntico al de una corrida sin reporte para los mismos thresholds
