# Tasks

## 1. Carteles RTP vanilla (opción B)

- [x] 1.1 Colocar 2 carteles apilados en spawn: superior narrativo en `-3, 48, 0`, inferior clicable en `-3, 47, 0`
- [x] 1.2 Aplicar en cartel inferior `click_event run_command:/rtp` (formato 26.3 con `command:`, no `value:`) + `allow_op_features:true` + hover en español — verificado con `data get`
- [x] 1.3 Verificar click derecho con cuenta no-OP (somerice__ deopeado): teleporta igual que `/rtp`
- [ ] 1.4 Verificar click sin permiso: muestra error y no teleporta (menor — el permiso viene por defecto en SimpleTP)

## 2. Permisos y protección

- [x] 2.1 Permiso RTP verificado (`lp check` true en cuenta deopeada) y cooldown SimpleTP = 300s en `config.yml`
- [x] 2.2 Región `spawn` (-4,46,-4 a 4,65,4): `build: deny` existente + flags agregados `tnt/creeper-explosion/other-explosion: deny` vía consola (2026-12-06)
- [x] 2.3 Intento de rotura como no-OP bloqueado (probado por el jugador)

## 3. Documentación

- [x] 3.1 Coordenadas finales: superior `-3, 48, 0`, inferior `-3, 47, 0` (comandos aplicados vía consola tmux el 2026-12-06)
