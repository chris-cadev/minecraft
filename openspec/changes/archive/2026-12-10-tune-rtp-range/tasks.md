# Tasks

## 1. Fuente de verdad en repo

- [x] 1.1 Crear `server/simpletp/rtp-range.yml` con `world: min-radius 1000, max-radius 500000, center 0,0` y verificar que el archivo existe y declara esos valores
- [x] 1.2 Crear `server/scripts/rtp-range.sh` (respaldo timestamp + parche idempotente de solo esas claves + gate de worldborder + `simpletp reload` + relectura de verificación) y verificar `bash -n` y `--help`/dry-run sin tocar el servidor

## 2. Aplicación en vivo y verificación

- [x] 2.1 Respaldar `plugins/SimpleTP/config.yml` remoto, aplicar el rango, correr `simpletp reload` y verificar relectura remota `min-radius: 1000 / max-radius: 5000​00` y resto de `rtp:` intacto (cooldown 300s, avoid-water, max-attempts, nether/end)
- [ ] 2.2 Probar 3-5 `/rtp` seguidos (o cartel de `add-rtp-sign`) y verificar destinos en corona ≥1000, mensaje `rtp.success`, y sin errores `rtp.failed` ni degradación de TPS en logs
- [ ] 2.3 Verificar `/spawn` y `/back` siguen operativos tras el cambio y documentar el resultado en el change
