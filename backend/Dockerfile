# Image dasar Debian bookworm agar kompatibel dengan paket MAFFT/IQ-TREE
FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# MAFFT + IQ-TREE + CA certificates (untuk BLAST/Entrez via HTTPS)
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        mafft \
        iqtree \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install -r requirements.txt

# Buat user non-root
RUN useradd --create-home --shell /usr/sbin/nologin appuser
COPY --chown=appuser:appuser app ./app

# Di Debian: mafft -> /usr/bin/mafft, iqtree -> /usr/bin/iqtree2
ENV MAFFT_PATH=/usr/bin/mafft \
    IQTREE_PATH=/usr/bin/iqtree2 \
    PORT=10000

USER appuser
EXPOSE 10000

# exec supaya uvicorn menerima SIGTERM langsung dari Render
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-10000}"]
