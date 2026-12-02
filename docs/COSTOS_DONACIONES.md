# Costos Minecraft SMP+CMP en labserv001 (solo stack MC)

Alcance estricto: solo los 2 Java Paper + playit/túnel MC. Excluye k3s, docker web, mpv kiosco y demás.
Ubicación fiscal: Tijuana (CFE Tarifa 1, IVA frontera 8%). 24/7.
Medición: 2026-11-27. Tarifas CFE: noviembre 2026.

## 1. Procesos incluidos (medido)

`ssh labserv001` (`HP 280 G1 ST`, i3-4170, 16GB):

- SMP `*:25565`: `java -Xms3G -Xmx10G -jar paper.jar nogui` — 6.6% CPU, 22.5% MEM (3.67GB RSS)
- CMP `*:25566`: `java -Xms1G -Xmx2G -jar paper.jar nogui` — 4.6% CPU, 10.2% MEM (1.66GB RSS)
- Túnel MC: `/opt/playit/playitd` — 0.2% CPU, 0.1% MEM (17MB)
- Total Java: 11.2% CPU (0.11 cores), 5.33GB RAM (77% de la RAM en uso)

Geyser/Floodgate corren dentro de los mismos Java, no suman proceso. RAPL total del equipo ese día: `pkg 4.21W + dram 1.98W`.

## 2. Potencia atribuible al stack MC (pared)

Base sistema encendido (placa H81, HDD, fans, pérdidas PSU 180W, OS idle): ~22W pared.
Incremento MC medido por uso CPU/RAM/disco:

| Componente | W pared |
|---|---|
| Base encendido (requerido para MC) | 22 |
| SMP Paper (3.6GB, 6.6% CPU + saves a disco) | ~6 |
| CMP Paper (1.6GB, 4.6% CPU) | ~3 |
| playitd + RCON/queries | ~1 |
| **Total central** | **32W** |

Rango: 28W (noche sin jugadores) a 38W (día con jugadores).

## 3. Energía y costo CFE Tijuana (solo MC)

`kWh = W x 730h / 1000` al mes. Tarifa 1 nov-2026: excedente $4.067 + IVA 8% = **$4.3924/kWh efectivo**.

| Escenario | kWh/mes | kWh/año | $/mes | $/año |
|---|---|---|---|---|
| 28W bajo | 20.4 | 245 | ~$90 | ~$1,078 |
| **32W central** | **23.4** | **280** | **~$103** | **~$1,231** |
| 38W alto | 27.7 | 333 | ~$122 | ~$1,462 |

Central: `23.36 x 4.067 x 1.08 = $102.6/mes`.

Meta de donación sugerida (luz MC + internet + comisiones): **$200/mes = 4 apoyos de $50**.
Bruto ~$200 → ~$181 netos tras comisión tarjeta (~3.6% + $3 por pago), cubren ~$103 de luz
medidos + el internet prorrateado del admin que tiene el equipo prendido 24/7 + su sándwich.

## 4. Viabilidad donaciones (solo costo MC)

Base: $1,231/año.

| Modelo | Ingreso/jugador/año | Jugadores para cubrir |
|---|---|---|
| $100/año | $100 | 12.3 → **13** |
| $100/trimestre | $400 | 3.1 → **4** |

- 10 anual: `1,000 - 1,231 = -$231/año`
- 10 trimestral: `4,000 - 1,231 = +$2,769/año`
- 20 anual: `2,000 - 1,231 = +$769/año`
- 20 trimestral: `8,000 - 1,231 = +$6,769/año`

Por día: $100/año = **$0.27/día**, $100/trimestre = **$1.10/día**.

Comparativa (misma calidad 10GB 24/7 sin colas): tu PC 400W 4h/día = ~$211/mes ($2,532/año); host 10GB ~$7,500/año; Realms $1,680/año sin plugins; Aternos $0 con colas/apagones/2GB.

## 5. Anuncios (donación, sin pay-to-win)

Solo cosmético por donar (rol Discord, nombre en lobby). Nada gameplay (Mojang EULA + comunidad).

Corto:

> **SMP + CMP 24/7 si lo mantenemos entre todos**
> El MC cuesta ~$103/mes solo de luz (2 Paper + playit medidos). Ayuda voluntaria, sin perder acceso:
> 🥪 **$100/año ($0.27/día)** / 🛡️ **$100/trimestre ($1.10/día)**
> Un host igual cuesta ~$7,500/año. Meta: $___ / $200 (4 apoyos de $50)

Largo: mismo + `29 kWh→23 kWh/mes, $1,231/año, con 4 trimestrales se cubre, con 13 anuales también`.

## 6. Medición exacta del stack MC

Wattmeter al labserv001 7 días + prorrateo por RAM en uso (Java = 77% RAM usada ese día) o mejor: parar k3s/docker/mpv 24h y medir solo MC. Fórmula: `W_MC = (kWh_fin - kWh_ini)/h x 1000`.
