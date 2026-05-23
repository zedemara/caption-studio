FROM python:3.12-slim

# ── System deps ───────────────────────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    curl \
    ca-certificates \
  && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
  && apt-get install -y nodejs \
  && rm -rf /var/lib/apt/lists/*

# ── Whisper ───────────────────────────────────────────────────────
RUN pip install --no-cache-dir openai-whisper

# Optional: pre-download the large model at build time so the first
# transcription is instant. Adds ~3 GB to the image. Comment out to
# keep the image smaller (model downloads on first use instead).
# RUN python3 -c "import whisper; whisper.load_model('large')"

# ── App ───────────────────────────────────────────────────────────
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

RUN mkdir -p uploads output

EXPOSE 4000

CMD ["node", "--import", "tsx/esm", "server.ts"]
