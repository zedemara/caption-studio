# Caption Studio — Windows Installer
# Run with: powershell -ExecutionPolicy Bypass -File install.ps1

$ErrorActionPreference = "Stop"

$REPO        = "https://github.com/zedemara/caption-studio"
$INSTALL_DIR = "$env:USERPROFILE\caption-studio"
$PORT        = 4000

function Write-Green ($msg) { Write-Host "  $msg" -ForegroundColor Green }
function Write-Yellow($msg) { Write-Host "  $msg" -ForegroundColor Yellow }
function Write-Red   ($msg) { Write-Host "  $msg" -ForegroundColor Red }
function Write-Blue  ($msg) { Write-Host "  $msg" -ForegroundColor Cyan }

Write-Host ""
Write-Blue "Caption Studio — installer"
Write-Host ""

# ── 1. Check Docker ────────────────────────────────────────────────
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Red "Docker not found."
    Write-Host ""
    Write-Host "    Please install Docker Desktop for Windows and re-run:"
    Write-Host "    https://www.docker.com/products/docker-desktop/"
    Write-Host ""
    Write-Host "    After installing, start Docker Desktop, then run this script again."
    exit 1
}

# ── 2. Start Docker if not running ────────────────────────────────
try {
    docker info 2>&1 | Out-Null
    Write-Green "Docker is running"
} catch {
    Write-Yellow "Docker is not running. Please open Docker Desktop and wait for it to start."
    Write-Host ""
    Write-Host "    Once the Docker whale icon in the taskbar shows 'Running',"
    Write-Host "    press Enter to continue..."
    Read-Host
    try {
        docker info 2>&1 | Out-Null
        Write-Green "Docker is running"
    } catch {
        Write-Red "Docker still not available. Make sure Docker Desktop is running."
        exit 1
    }
}

# ── 3. Download / update the app ──────────────────────────────────
if (Test-Path "$INSTALL_DIR\.git") {
    Write-Host "  Updating Caption Studio..."
    git -C $INSTALL_DIR pull --quiet
    Write-Green "Updated"
} else {
    Write-Host "  Downloading Caption Studio..."
    if (Get-Command git -ErrorAction SilentlyContinue) {
        git clone --depth 1 $REPO $INSTALL_DIR --quiet
    } else {
        $TMP = [System.IO.Path]::GetTempPath() + "caption-studio-" + [System.Guid]::NewGuid()
        New-Item -ItemType Directory -Path $TMP | Out-Null
        $ZIP = "$TMP\cs.zip"
        Invoke-WebRequest "$REPO/archive/refs/heads/main.zip" -OutFile $ZIP
        Expand-Archive $ZIP -DestinationPath $TMP
        Move-Item "$TMP\caption-studio-main" $INSTALL_DIR
        Remove-Item $TMP -Recurse -Force
    }
    Write-Green "Downloaded"
}

Set-Location $INSTALL_DIR

# ── 4. Check port ─────────────────────────────────────────────────
$portInUse = Get-NetTCPConnection -LocalPort $PORT -ErrorAction SilentlyContinue
if ($portInUse) {
    Write-Yellow "Port $PORT is already in use."
    Write-Host "     Stop whatever is using it and try again, or change PORT in docker-compose.yml."
    Write-Host ""
}

# ── 5. Build & start ──────────────────────────────────────────────
Write-Host ""
Write-Yellow "Building — first run takes 5-10 min"
Write-Host "  (downloading Whisper, ffmpeg, Node.js — only happens once)"
Write-Host ""

docker compose up --build -d

Write-Host ""
Write-Green "Caption Studio is running -> http://localhost:$PORT"
Write-Host ""
Write-Host "  Stop anytime:    docker compose --project-directory $INSTALL_DIR down"
Write-Host "  Start next time: docker compose --project-directory $INSTALL_DIR up -d"
Write-Host ""

Start-Sleep 1
Start-Process "http://localhost:$PORT"
