# Slim CUDA-less image that runs on any host. For GPU, swap the base for
# nvidia/cuda:12.1.1-runtime-ubuntu22.04 and install the matching torch wheels.
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    TRUTHLENS_CACHE_DIR=/root/.cache/truthlens

# System deps — ffmpeg for video, libgl for opencv, libsndfile for audio,
# libgomp for onnxruntime, libmagic for MIME sniffing.
RUN apt-get update && apt-get install -y --no-install-recommends \
        ffmpeg \
        libgl1 \
        libglib2.0-0 \
        libsndfile1 \
        libgomp1 \
        libmagic1 \
        curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY app ./app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
