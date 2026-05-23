# Caption Studio

AI-powered karaoke-style captions for short-form video. Drop a clip, get word-level transcription via Whisper, style it with presets or build your own, and export a captioned MP4 — all in a browser running locally on your machine.

---

## Features

- **Auto-transcription** — Whisper `large` model, 20+ languages, or auto-detect
- **Word-level timing** — each word is individually synced and highlighted
- **5 animation styles** — Pop, Bounce, Slide, Typewriter, Highlight (CapCut-style)
- **Built-in presets** — ZT Main, Yellow Karaoke, CapCut Highlight, Typewriter
- **Custom style creator** — font, size, color, stroke, glow, shadow, position
- **140+ bundled fonts** + upload your own (TTF / OTF / WOFF / WOFF2)
- **System font import** — pull in fonts already installed on your OS
- **Editable transcript** — fix mis-transcribed words and adjust timings
- **Project history** — manage multiple videos, undo/redo with Cmd/Ctrl+Z
- **Dark / Light mode** — follows your OS preference
- **Export to MP4** — renders via Remotion (H.264, 1080×1920)

---

## Requirements

- **Docker Desktop** — the only hard requirement. Everything else runs inside the container.
- macOS 12+, Windows 10/11, or Linux

---

## Install

### macOS / Linux

Open Terminal and run:

```bash
curl -fsSL https://raw.githubusercontent.com/zedemara/caption-studio/main/install.sh | bash
```

This script will:
1. Install Homebrew + Docker Desktop if missing (macOS)
2. Clone the repo to `~/caption-studio`
3. Build the Docker image (5–10 min on first run — downloads Whisper, ffmpeg, Node.js)
4. Open `http://localhost:4000` in your browser

> **Subsequent starts:** `docker compose --project-directory ~/caption-studio up -d`  
> **Stop:** `docker compose --project-directory ~/caption-studio down`

### Windows

1. Install [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/) and start it
2. Open **PowerShell** and run:

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/zedemara/caption-studio/main/install.ps1 | iex"
```

Or download `install.ps1` and double-click it.

> **Subsequent starts:** `docker compose --project-directory $env:USERPROFILE\caption-studio up -d`

### Manual install (any platform)

```bash
git clone https://github.com/zedemara/caption-studio.git
cd caption-studio
docker compose up --build -d
# open http://localhost:4000
```

---

## Usage

1. **Drop or browse** for a video file (MP4, MOV, MKV)
2. **Pick a language** or leave on auto-detect
3. Click **Start Transcription** — Whisper processes the audio (30s clip ≈ 20s)
4. **Choose a preset** or open the style creator to tune everything
5. **Edit the transcript** on the Transcript tab if any words are wrong
6. Hit **Export** — rendering runs server-side and takes about the same time as the clip duration
7. Click **Save As…** to download the MP4

---

## Development

Requires: **Node.js 20+**, **Python 3.12+**, **ffmpeg**, **openai-whisper**

```bash
# Install Python dependencies
pip install openai-whisper

# Install Node dependencies
npm install

# Run dev server (hot-reload on both client + server)
npm run dev
```

- Client: `http://localhost:5200` (Vite)
- API server: `http://localhost:4000` (Express)

```bash
# Unit tests
npm test

# E2E tests (requires both dev servers running)
npm run test:e2e

# Production build
npm run build
node --import tsx/esm server.ts
```

### Project structure

```
├── server.ts              # Express API (upload, transcribe, render, fonts)
├── src/
│   ├── App.tsx            # Root — project state + routing between pages
│   ├── types.ts           # Shared types + DEFAULT_PARAMS
│   ├── presets.ts         # Built-in caption presets
│   ├── pages/
│   │   ├── UploadPage.tsx # Drop zone + language picker + transcription flow
│   │   └── EditorPage.tsx # Player + controls + render/export
│   ├── components/
│   │   ├── Controls.tsx          # All style sliders / pickers
│   │   ├── PresetPicker.tsx      # Preset grid
│   │   ├── StyleCreatorModal.tsx # New preset wizard
│   │   ├── TranscriptEditor.tsx  # Word-level editor
│   │   └── ProjectHistory.tsx    # Left sidebar
│   └── remotion/
│       ├── CaptionVideo.tsx  # Remotion root composition
│       ├── Captions.tsx      # Caption layout + all animation logic
│       └── index.ts          # Remotion entry point
├── public/fonts/          # Bundled fonts served statically
├── Dockerfile             # python:3.12-slim + Node 20 + ffmpeg + Whisper
├── docker-compose.yml     # Single-service compose with persistent volumes
├── install.sh             # macOS/Linux one-command installer
└── install.ps1            # Windows PowerShell installer
```

### API endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/upload` | Upload video; returns `videoSrc`, `fps`, `durationInFrames` |
| POST | `/api/transcribe` | Run Whisper; returns `words[]` with start/end times |
| POST | `/api/render` | Render with Remotion; returns download `url` |
| GET  | `/api/fonts` | List fonts in `public/fonts/` |
| POST | `/api/upload-font` | Upload a font file |
| POST | `/api/import-system-fonts` | Copy system fonts into `public/fonts/` |

---

## Docker volumes

| Volume | Contents |
|--------|----------|
| `uploads` | Uploaded source videos |
| `output` | Rendered captioned videos |
| `whisper-cache` | Downloaded Whisper model weights (~3 GB for `large`) |

Whisper downloads the model on first transcription. To pre-bake it into the image (faster first run, +3 GB image size), uncomment the `RUN python3 -c ...` line in the `Dockerfile`.

---

## Before publishing

1. Update the `REPO` variable in `install.sh` and `install.ps1` to your actual GitHub URL
2. Run `git init && git add . && git commit -m "initial"` in the project directory
3. Push to GitHub and make the repo public
4. Share the one-liner install command

---

## License

MIT — see [LICENSE](LICENSE)
