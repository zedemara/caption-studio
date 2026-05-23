import { test, expect } from '@playwright/test';
import path from 'path';

const VIDEO = path.join(__dirname, 'fixtures', 'test-video.mp4');

// ── Upload page ──────────────────────────────────────────────────────────────

test('upload page loads and shows drop zone', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=Caption Studio')).toBeVisible();
  await expect(page.locator('text=/drop|upload/i').first()).toBeVisible();
});

// ── Full upload → editor flow ────────────────────────────────────────────────

test('uploading a video opens the editor with ZT Main preset active', async ({ page }) => {
  await page.goto('/');

  // Upload the test video via the hidden file input
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(VIDEO);

  // Wait for transcription + editor to load (can be slow with Whisper)
  await expect(page.locator('text=ZT Main')).toBeVisible({ timeout: 90_000 });

  // ZT Main should be highlighted with the ON badge
  await expect(page.locator('text=ON')).toBeVisible();
});

// ── Editor: preset switching ─────────────────────────────────────────────────

test('clicking Yellow Karaoke activates it and shows ON badge', async ({ page }) => {
  await page.goto('/');
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(VIDEO);
  await expect(page.locator('text=ZT Main')).toBeVisible({ timeout: 90_000 });

  await page.locator('text=Yellow Karaoke').click();
  // ON badge should now sit near Yellow Karaoke, not ZT Main
  const onBadges = page.locator('text=ON');
  await expect(onBadges).toHaveCount(1);
});

// ── Editor: CUSTOM state ─────────────────────────────────────────────────────

test('adjusting a slider shows CUSTOM badge', async ({ page }) => {
  await page.goto('/');
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(VIDEO);
  await expect(page.locator('text=ZT Main')).toBeVisible({ timeout: 90_000 });

  // Move the Font Size slider
  const slider = page.locator('input[type="range"]').first();
  await slider.focus();
  await page.keyboard.press('ArrowRight');

  await expect(page.locator('text=/CUSTOM/')).toBeVisible();
});

// ── Editor: Style tab tabs ───────────────────────────────────────────────────

test('switching to Transcript tab shows word inputs', async ({ page }) => {
  await page.goto('/');
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(VIDEO);
  await expect(page.locator('text=ZT Main')).toBeVisible({ timeout: 90_000 });

  await page.locator('button', { hasText: 'transcript' }).click();
  // Transcript editor should show at least one input field per word
  await expect(page.locator('input[type="text"]').first()).toBeVisible();
});

// ── Editor: Save button ──────────────────────────────────────────────────────

test('Save button shows Saved confirmation', async ({ page }) => {
  await page.goto('/');
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(VIDEO);
  await expect(page.locator('text=ZT Main')).toBeVisible({ timeout: 90_000 });

  await page.locator('button', { hasText: 'Save' }).first().click();
  await expect(page.locator('text=✓ Saved')).toBeVisible();
});

// ── Project history ──────────────────────────────────────────────────────────

test('uploaded project appears in the sidebar', async ({ page }) => {
  await page.goto('/');
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles(VIDEO);
  await expect(page.locator('text=ZT Main')).toBeVisible({ timeout: 90_000 });

  // The video filename (without extension) should appear in the sidebar
  await expect(page.locator('[data-testid="project-sidebar"]').or(
    page.locator('text=test-video')
  )).toBeVisible();
});
