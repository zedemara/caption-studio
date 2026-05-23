import express from 'express';
import multer from 'multer';
import cors from 'cors';
import { execSync, spawnSync, exec } from 'child_process';
import { promisify } from 'util';
import { createRequire } from 'module';
import os from 'os';

const execAsync = promisify(exec);
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 4000;

// Restrict CORS to localhost origins only (dev Vite port + production port)
app.use(cors({
  origin: [
    'http://localhost:4000', 'http://127.0.0.1:4000',
    'http://localhost:5200', 'http://127.0.0.1:5200',
  ],
}));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/output',  express.static(path.join(__dirname, 'output')));
app.use('/fonts',   express.static(path.join(__dirname, 'public/fonts')));

const upload = multer({
  dest: path.join(__dirname, 'uploads'),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2 GB
});

// Font uploads go straight to public/fonts with original (sanitised) filename
const fontStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(__dirname, 'public', 'fonts')),
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, safe);
  },
});
const fontUpload = multer({
  storage: fontStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.ttf', '.otf', '.woff', '.woff2'].includes(ext)) cb(null, true);
    else cb(new Error('Only .ttf / .otf / .woff / .woff2 files allowed'));
  },
});

// ── POST /api/upload ───────────────────────────────────────────────────────────
app.post('/api/upload', upload.single('video'), (req, res) => {
  if (!req.file) { res.status(400).send('No file'); return; }

  // Keep original extension
  const ext  = path.extname(req.file.originalname) || '.mp4';
  const dest = req.file.path + ext;
  fs.renameSync(req.file.path, dest);

  // Get duration + fps via ffprobe
  const probe = JSON.parse(
    execSync(`ffprobe -v quiet -print_format json -show_streams "${dest}"`).toString()
  );
  const vStream = probe.streams.find((s: { codec_type: string }) => s.codec_type === 'video');
  const duration: number = parseFloat(vStream?.duration ?? '30');
  const [num, den] = (vStream?.r_frame_rate ?? '24/1').split('/').map(Number);
  const fps = Math.round(num / den);
  const durationInFrames = Math.ceil(duration * fps);

  const videoSrc = `/uploads/${path.basename(dest)}`;
  res.json({ videoSrc, fps, durationInFrames });
});

// ── POST /api/upload-font ─────────────────────────────────────────────────────
app.post('/api/upload-font', fontUpload.single('font'), (req, res) => {
  if (!req.file) { res.status(400).send('No file'); return; }
  const ext    = path.extname(req.file.originalname);
  const family = path.basename(req.file.originalname, ext);
  res.json({ family, file: req.file.filename });
});

// ── GET /api/fonts ────────────────────────────────────────────────────────────
app.get('/api/fonts', (_req, res) => {
  const fontsDir = path.join(__dirname, 'public', 'fonts');
  const FONT_EXTS = new Set(['.ttf', '.otf', '.woff', '.woff2']);
  try {
    const fonts = fs.readdirSync(fontsDir)
      .filter(f => FONT_EXTS.has(path.extname(f).toLowerCase()))
      .map(f => ({ family: path.basename(f, path.extname(f)), file: f }))
      .sort((a, b) => a.family.localeCompare(b.family));
    res.json(fonts);
  } catch { res.json([]); }
});

// ── POST /api/import-system-fonts ─────────────────────────────────────────────
app.post('/api/import-system-fonts', (_req, res) => {
  const fontDirs = [
    path.join(os.homedir(), 'Library', 'Fonts'),
    '/Library/Fonts',
    '/System/Library/Fonts',
    path.join(os.homedir(), '.fonts'),          // Linux user fonts
    '/usr/share/fonts',                          // Linux system fonts
  ];
  const FONT_EXTS = new Set(['.ttf', '.otf', '.woff', '.woff2']);
  const fontsDir = path.join(__dirname, 'public', 'fonts');
  let count = 0;

  for (const dir of fontDirs) {
    if (!fs.existsSync(dir)) continue;
    let files: string[];
    try { files = fs.readdirSync(dir); } catch { continue; }
    for (const file of files) {
      if (!FONT_EXTS.has(path.extname(file).toLowerCase())) continue;
      const safe = file.replace(/[^a-zA-Z0-9._-]/g, '_');
      const dest = path.join(fontsDir, safe);
      if (!fs.existsSync(dest)) {
        try { fs.copyFileSync(path.join(dir, file), dest); count++; } catch { /* skip locked */ }
      }
    }
  }

  res.json({ count });
});

// ── POST /api/transcribe ───────────────────────────────────────────────────────
app.post('/api/transcribe', (req, res) => {
  const { videoSrc, language } = req.body as { videoSrc: string; language?: string };

  // Guard against path traversal — videoSrc must resolve inside uploads/
  const uploadsDir = path.join(__dirname, 'uploads');
  const filePath   = path.resolve(uploadsDir, path.basename(videoSrc));
  if (!filePath.startsWith(uploadsDir + path.sep) && filePath !== uploadsDir) {
    res.status(400).send('Invalid video path'); return;
  }

  const outDir = path.join(__dirname, 'uploads');
  const whisperArgs = [filePath, '--model', 'large', '--output_format', 'json', '--word_timestamps', 'True', '--output_dir', outDir];
  if (language) whisperArgs.splice(1, 0, '--language', language);

  const result = spawnSync('whisper', whisperArgs, { encoding: 'utf8', timeout: 600_000 });
  if (result.status !== 0) { res.status(500).send(result.stderr || 'Whisper failed'); return; }

  const base    = path.basename(filePath, path.extname(filePath));
  const jsonPath = path.join(outDir, base + '.json');
  const data    = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

  const words = data.segments.flatMap((seg: { words?: { word: string; start: number; end: number }[] }) =>
    (seg.words ?? []).map((w) => ({ word: w.word.trim(), start: w.start, end: w.end })).filter((w: { word: string }) => w.word)
  );

  res.json({ words });
});

// ── POST /api/render ───────────────────────────────────────────────────────────
app.post('/api/render', async (req, res) => {
  const { videoSrc, words, params, durationInFrames, fps, customFonts } = req.body;

  // Validate numeric fields before they touch the shell command
  const frames = Math.floor(Number(durationInFrames));
  if (!Number.isFinite(frames) || frames <= 0) {
    res.status(400).send('Invalid durationInFrames'); return;
  }

  const outputName = `output_${Date.now()}.mp4`;
  const outputPath = path.join(__dirname, 'output', outputName);

  // Write props to temp file to avoid shell length limits
  const propsPath = path.join(__dirname, 'uploads', `props_${Date.now()}.json`);
  const fullVideoSrc = `http://localhost:${PORT}${videoSrc}`;
  fs.writeFileSync(propsPath, JSON.stringify({ ...params, videoSrc: fullVideoSrc, words, customFonts: customFonts ?? [] }));

  try {
    // execAsync is non-blocking so Express can still serve /uploads while rendering
    await execAsync(
      `npx remotion render src/remotion/index.ts CaptionVideo` +
      ` --output="${outputPath}"` +
      ` --props="${propsPath}"` +
      ` --codec=h264` +
      ` --duration=${frames}`,
      { cwd: __dirname, timeout: 600_000 }
    );
    fs.unlinkSync(propsPath);
    res.json({ url: `/output/${outputName}` });
  } catch (e: unknown) {
    try { fs.unlinkSync(propsPath); } catch { /* already gone */ }
    res.status(500).send(e instanceof Error ? e.message : 'Render failed');
  }
});

// Serve the Vite build when it exists (production / Docker)
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(path.join(distPath, 'index.html'))) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

export { app };

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => console.log(`Caption Studio → http://localhost:${PORT}`));
}
