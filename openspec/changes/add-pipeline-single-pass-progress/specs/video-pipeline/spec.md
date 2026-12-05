# Spec Delta

## ADDED Requirements

### Requirement: Progreso de detección en fase única con minuto y ETA

Durante el análisis el sistema SHALL emitir a stderr líneas `progreso:` con una sola fase `analizando`, incluyendo porcentaje, minuto actual sobre duración total y ETA en segundos, de modo que CLI y TUI muestren avance continuo sin esperar al encode. El encode conserva su formato `progreso: N%` actual.

#### Scenario: Dry-run y corrida real reportan fase única con minuto y ETA
- **WHEN** se corre `process.py` (con o sin `--dry-run`) sobre un raw
- **THEN** stderr contiene líneas `progreso: analizando N% MM:SS/TT:TT ETA Ns` con N creciendo de 0 a 100 y el minuto avanzando con el análisis

#### Scenario: TUI muestra fase única sin cambiar protocolo
- **WHEN** la TUI ejecuta el pipeline desde `Preparar raw`
- **THEN** la pantalla de análisis muestra la línea recibida (ya filtra por prefijo `progreso:`) y el encode sigue mostrando `progreso: N%` como antes

#### Scenario: Detección no altera resultados
- **WHEN** se corre con el pase único activado
- **THEN** el EDL (cortes, keeps, ratio) es idéntico al del esquema anterior de dos pasadas para los mismos thresholds

## ADDED Requirements

### Requirement: Dependencia de progreso instalada y pineada

El pipeline SHALL declarar `better-ffmpeg-progress==7.1.0` como dependencia documentada y fallar con mensaje accionable (qué instalar) si no está disponible al correr `channel:process`.

#### Scenario: Falta la dependencia
- **WHEN** se corre `process.py` sin `better-ffmpeg-progress` instalado
- **THEN** sale !=0 con mensaje que indica el comando `pip install` exacto, sin traceback críptico

### Requirement: Log de ffmpeg fuera del repo

Cada corrida SHALL escribir el stderr de ffmpeg del pase de detección en `exports/<nombre>.ffmpeg.log` (disco externo, junto al EDL) y nunca en el repo; el log persiste como auditoría salvo que se pida lo contrario.

#### Scenario: Log junto a la salida
- **WHEN** se completa (o falla) una corrida sobre un raw
- **THEN** existe `exports/<nombre>.ffmpeg.log` con el stderr de detección y `git status --porcelain` no lista ese archivo
