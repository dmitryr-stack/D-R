# D | R Life Server: nur Python-Standardbibliothek, kein Build-Schritt. Schlüssel kommen nur aus Umgebungsvariablen.
FROM python:3.13-slim
WORKDIR /app
COPY collect.py probes.json shell.html theme.css app.js ./
COPY server/server.py server/server.py
RUN useradd --system --no-create-home app && mkdir /data && chown app /data
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 DRLIVE_DATA_DIR=/data
USER app
CMD ["python3", "-I", "server/server.py"]
