import { describe, it, expect, beforeEach } from 'vitest';
import { PRESETS } from '../presets';
import { DEFAULT_PARAMS } from '../types';

// ── PRESETS shape ────────────────────────────────────────────────────────────

describe('PRESETS', () => {
  it('every preset has required fields', () => {
    for (const p of PRESETS) {
      expect(p.id).toBeTruthy();
      expect(p.name).toBeTruthy();
      expect(p.params.fontFamily).toBeTruthy();
      expect(p.params.animationType).toBeTruthy();
    }
  });

  it('all built-in IDs are unique', () => {
    const ids = PRESETS.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ZT Main is the first preset', () => {
    expect(PRESETS[0].id).toBe('zt-talk-expand');
  });

  it('Yellow Karaoke has animationType none', () => {
    const yk = PRESETS.find(p => p.id === 'yellow-karaoke')!;
    expect(yk.params.animationType).toBe('none');
  });
});

// ── DEFAULT_PARAMS matches ZT Main ──────────────────────────────────────────

describe('DEFAULT_PARAMS', () => {
  const ztMain = PRESETS.find(p => p.id === 'zt-talk-expand')!;

  it('fontFamily matches ZT Main', () => {
    expect(DEFAULT_PARAMS.fontFamily).toBe(ztMain.params.fontFamily);
  });

  it('activeColor matches ZT Main', () => {
    expect(DEFAULT_PARAMS.activeColor).toBe(ztMain.params.activeColor);
  });

  it('animationType matches ZT Main', () => {
    expect(DEFAULT_PARAMS.animationType).toBe(ztMain.params.animationType);
  });
});

// ── findMatchingPreset (extracted logic) ─────────────────────────────────────

const MATCH_KEYS = [
  'fontFamily', 'fontSize', 'activeColor', 'inactiveColor',
  'animationType', 'strokeWidth', 'glowType', 'wordScale', 'letterSpacingExpand',
] as const;

function findMatchingPreset(
  params: typeof DEFAULT_PARAMS,
  presets: typeof PRESETS,
): string | null {
  return presets.find(p => MATCH_KEYS.every(k => p.params[k] === params[k]))?.id ?? null;
}

describe('findMatchingPreset', () => {
  it('returns ZT Main id when params equal DEFAULT_PARAMS', () => {
    expect(findMatchingPreset(DEFAULT_PARAMS, PRESETS)).toBe('zt-talk-expand');
  });

  it('returns null when params do not match any preset', () => {
    const custom = { ...DEFAULT_PARAMS, fontFamily: '1up', fontSize: 42 };
    expect(findMatchingPreset(custom, PRESETS)).toBeNull();
  });

  it('returns correct id for Yellow Karaoke params', () => {
    const yk = PRESETS.find(p => p.id === 'yellow-karaoke')!;
    expect(findMatchingPreset(yk.params, PRESETS)).toBe('yellow-karaoke');
  });

  it('returns null when a single key differs', () => {
    const almostZt = { ...DEFAULT_PARAMS, fontSize: 99 };
    expect(findMatchingPreset(almostZt, PRESETS)).toBeNull();
  });
});

// ── localStorage preset persistence ─────────────────────────────────────────

const USER_PRESETS_KEY = 'caption_studio_user_presets_v1';

function saveUserPresets(presets: typeof PRESETS) {
  localStorage.setItem(
    USER_PRESETS_KEY,
    JSON.stringify(presets.filter(p => !p.builtin)),
  );
}

function loadUserPresets(): typeof PRESETS {
  try {
    const saved = localStorage.getItem(USER_PRESETS_KEY);
    if (saved) {
      return (JSON.parse(saved) as typeof PRESETS).map(p => ({
        ...p,
        params: { animationType: 'pop' as const, highlightColor: '#feff06', ...p.params },
      }));
    }
  } catch { /* ignore */ }
  return [];
}

describe('user preset persistence', () => {
  beforeEach(() => localStorage.clear());

  it('loadUserPresets returns [] when localStorage is empty', () => {
    expect(loadUserPresets()).toEqual([]);
  });

  it('built-in presets are NOT saved to localStorage', () => {
    saveUserPresets(PRESETS);
    expect(localStorage.getItem(USER_PRESETS_KEY)).toBe('[]');
  });

  it('user-created presets round-trip through localStorage', () => {
    const custom = [{ id: 'my-style', name: 'My Style', params: DEFAULT_PARAMS }];
    saveUserPresets(custom);
    const loaded = loadUserPresets();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('My Style');
  });

  it('migration fills missing animationType on load', () => {
    const legacy = [{ id: 'old', name: 'Old', params: { ...DEFAULT_PARAMS } }];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (legacy[0].params as any).animationType;
    localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(legacy));
    const loaded = loadUserPresets();
    expect(loaded[0].params.animationType).toBe('pop');
  });
});
