import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import path from 'path';
import fs from 'fs';

// Dynamically import the Express app from server.ts
// We run these tests against the real server logic (no mocks for routes).
let app: Express.Application;

beforeAll(async () => {
  const mod = await import('../../server.js').catch(() => import('../../server.ts'));
  app = (mod as { app: Express.Application }).app;
});

describe('GET /api/fonts', () => {
  it('returns an array of font objects', async () => {
    const res = await request(app).get('/api/fonts');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) {
      expect(res.body[0]).toHaveProperty('family');
      expect(res.body[0]).toHaveProperty('file');
    }
  });

  it('each font file has a supported extension', async () => {
    const res = await request(app).get('/api/fonts');
    const EXTS = new Set(['.ttf', '.otf', '.woff', '.woff2']);
    for (const font of res.body) {
      expect(EXTS.has(path.extname(font.file).toLowerCase())).toBe(true);
    }
  });
});

describe('POST /api/upload-font', () => {
  const tmpFont = path.join(process.cwd(), 'public', 'fonts', '_test_dummy.ttf');

  afterAll(() => {
    if (fs.existsSync(tmpFont)) fs.unlinkSync(tmpFont);
  });

  it('rejects upload with no file', async () => {
    const res = await request(app).post('/api/upload-font');
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('accepts a valid .ttf upload and returns family + file', async () => {
    // Create a minimal valid TTF header (just enough for multer to accept)
    const minimalTtf = Buffer.alloc(12, 0);
    minimalTtf.writeUInt32BE(0x00010000, 0); // sfVersion: TrueType

    const res = await request(app)
      .post('/api/upload-font')
      .attach('font', minimalTtf, '_test_dummy.ttf');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('family');
    expect(res.body).toHaveProperty('file');
    expect(res.body.family).toBe('_test_dummy');
  });
});
