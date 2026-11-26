# mc-applier — puente RCON (solo stdlib). Sin secretos horneados:
# APPLIER_TOKEN y rcon.env (passwords RCON) entran por entorno/volumen.
FROM python:3.12-alpine
WORKDIR /app
COPY applier.py rcon.map ./
ENV APPLIER_HOST=0.0.0.0 APPLIER_PORT=18080 PYTHONUNBUFFERED=1
EXPOSE 18080
CMD ["python", "applier.py"]
