#!/usr/bin/env bash
set -e

REPO="https://github.com/zedemara/caption-studio"
INSTALL_DIR="$HOME/caption-studio"
PORT=4000

G='\033[0;32m'; Y='\033[1;33m'; R='\033[0;31m'; B='\033[1;34m'; N='\033[0m'

echo ""
echo -e "${B}  Caption Studio — installer${N}"
echo ""

OS="$(uname -s)"

# ── 1. Install Docker if missing ──────────────────────────────────
if ! command -v docker &>/dev/null; then

  if [[ "$OS" == "Darwin" ]]; then
    echo "  Docker not found. Installing via Homebrew…"

    if ! command -v brew &>/dev/null; then
      echo "  Installing Homebrew first (you may be asked for your password)…"
      /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
      # activate brew in the current shell (works on both Intel and Apple Silicon)
      eval "$(/opt/homebrew/bin/brew shellenv 2>/dev/null)" \
        || eval "$(/usr/local/bin/brew shellenv 2>/dev/null)"
    fi

    brew install --cask docker --quiet
    echo -e "${G}  ✓ Docker Desktop installed${N}"

  elif [[ "$OS" == "Linux" ]]; then
    echo "  Docker not found. Installing (you may be asked for your password)…"
    curl -fsSL https://get.docker.com | sh
    sudo systemctl enable --now docker
    sudo usermod -aG docker "$USER"
    echo -e "${G}  ✓ Docker installed${N}"

  else
    echo -e "${R}  ✗ Cannot auto-install Docker on $OS.${N}"
    echo "    Please install Docker Desktop manually and re-run:"
    echo "    https://www.docker.com/products/docker-desktop/"
    exit 1
  fi
fi

# ── 2. Start Docker if it isn't running ──────────────────────────
if ! docker info &>/dev/null 2>&1; then

  if [[ "$OS" == "Darwin" ]]; then
    echo "  Opening Docker Desktop…"
    open -a Docker
    echo ""
    echo -e "${Y}  → If a license agreement appears, please accept it.${N}"
    echo -n "  Waiting for Docker to finish starting"
    until docker info &>/dev/null 2>&1; do sleep 2; printf "."; done
    echo ""

  elif [[ "$OS" == "Linux" ]]; then
    sudo systemctl start docker
    sleep 3
  fi
fi

# On Linux the user may not be in the docker group yet in this session;
# fall back to sudo docker if plain docker still fails.
DOCKER="docker"
if ! docker ps &>/dev/null 2>&1 && command -v sudo &>/dev/null; then
  DOCKER="sudo docker"
fi

echo -e "${G}  ✓ Docker is running${N}"

# ── 3. Download / update the app ─────────────────────────────────
if [ -d "$INSTALL_DIR/.git" ]; then
  echo "  Updating Caption Studio…"
  git -C "$INSTALL_DIR" pull --quiet
  echo -e "${G}  ✓ Updated${N}"
else
  echo "  Downloading Caption Studio…"
  if command -v git &>/dev/null; then
    git clone --depth 1 "$REPO" "$INSTALL_DIR" --quiet
  else
    TMP=$(mktemp -d)
    curl -fsSL "$REPO/archive/refs/heads/main.zip" -o "$TMP/cs.zip"
    unzip -q "$TMP/cs.zip" -d "$TMP"
    mv "$TMP/caption-studio-main" "$INSTALL_DIR"
    rm -rf "$TMP"
  fi
  echo -e "${G}  ✓ Downloaded${N}"
fi

cd "$INSTALL_DIR"

# ── 4. Check the port is free ─────────────────────────────────────
if lsof -i ":$PORT" &>/dev/null 2>&1; then
  echo -e "${Y}  ⚠  Port $PORT is already in use.${N}"
  echo "     Stop whatever is running on it and try again, or change PORT in docker-compose.yml."
  echo ""
fi

# ── 5. Build & start ─────────────────────────────────────────────
echo ""
echo -e "  Building — ${Y}first run takes 5–10 min${N}"
echo "  (downloading Whisper, ffmpeg, Node.js — only happens once)"
echo ""

$DOCKER compose up --build -d

echo ""
echo -e "${G}  ✓ Caption Studio is running → http://localhost:${PORT}${N}"
echo ""
echo "  Stop anytime:    docker compose --project-directory $INSTALL_DIR down"
echo "  Start next time: docker compose --project-directory $INSTALL_DIR up -d"
echo ""

sleep 1
command -v open    &>/dev/null && open    "http://localhost:$PORT"
command -v xdg-open &>/dev/null && xdg-open "http://localhost:$PORT"
