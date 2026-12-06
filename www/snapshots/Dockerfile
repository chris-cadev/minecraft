FROM python:3.15-slim

# JRE para leer homes.mv.db (H2 shadeado dentro de simpletp.jar, montado en /mc).
# libatomic1: el node embebido de playwright lo exige antes de --with-deps.
RUN apt-get update \
  && apt-get install -y --no-install-recommends default-jre-headless fonts-dejavu libatomic1 \
  && rm -rf /var/lib/apt/lists/*

COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt \
  && python -m playwright install --with-deps chromium

COPY snapshot.py dump_homes.sh /app/
WORKDIR /app

# Vars: MC_DIR=/mc (ro, host del MC), CADDY_URL=http://caddy (red interna),
# ARCHIVO_DIR=/archivo, FECHA=YYYY-MM-DD (la pone el cron).
ENV MC_DIR=/mc CADDY_URL=http://caddy ARCHIVO_DIR=/archivo
ENTRYPOINT ["python", "/app/snapshot.py"]
