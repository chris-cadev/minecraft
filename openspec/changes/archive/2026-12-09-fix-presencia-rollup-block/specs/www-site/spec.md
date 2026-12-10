# Spec Delta

## MODIFIED Requirements

### Requirement: SSR del landing no bloqueado por el sondeo de presencia

El sistema SHALL mantener el TTFB de origen de `GET /` por debajo de 1s en p50 **y p99** aun con el escritor de presencia activo (`PRESENCIA_WRITER=1`): el tick de sondeo/rollup/aprendizaje no SHALL bloquear el render del request en el event loop de Node más de una fracción del intervalo de sondeo.

#### Scenario: Tick de presencia concurrente con visita

- **WHEN** el poller sondea mundos inalcanzables (timeouts) mientras un visitante abre `/`
- **THEN** el origen responde `/` en < 1s (p50) y la página sigue 200 con el shell de tráfico neutro (hidratación por la isla).

#### Scenario: Rollup horario concurrente con visita

- **WHEN** el rollup horario recomputa mientras un visitante abre `/`
- **THEN** el origen responde `/` en < 1s (p99) sin esperar al rollup.
