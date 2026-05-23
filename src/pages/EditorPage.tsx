import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { CaptionVideo } from '../remotion/CaptionVideo';
import { Controls } from '../components/Controls';
import { PresetPicker } from '../components/PresetPicker';
import { StyleCreatorModal } from '../components/StyleCreatorModal';
import { TranscriptEditor } from '../components/TranscriptEditor';
import { ProjectHistory } from '../components/ProjectHistory';
import { PRESETS } from '../presets';
import type { Preset } from '../presets';
import type { Project, CaptionParams, CustomFont, Word } from '../types';

type Snapshot = { params: CaptionParams; words: Word[] };

const MATCH_KEYS: (keyof CaptionParams)[] = [
  'fontFamily', 'fontSize', 'activeColor', 'inactiveColor',
  'animationType', 'strokeWidth', 'glowType', 'wordScale', 'letterSpacingExpand',
];

function findMatchingPreset(params: CaptionParams, presets: Preset[]): string | null {
  return presets.find(p => MATCH_KEYS.every(k => p.params[k] === params[k]))?.id ?? null;
}

const USER_PRESETS_KEY = 'caption_studio_user_presets_v1';

function loadUserPresets(): Preset[] {
  try {
    const saved = localStorage.getItem(USER_PRESETS_KEY);
    if (saved) {
      return (JSON.parse(saved) as Preset[]).map(p => ({
        ...p,
        params: { animationType: 'pop', highlightColor: '#feff06', ...p.params },
      }));
    }
  } catch { /* ignore */ }
  return [];
}

function loadPresets(): Preset[] {
  return [...PRESETS, ...loadUserPresets()];
}

async function loadFontInBrowser(family: string, file: string) {
  try {
    const face = new FontFace(family, `url('/fonts/${file}')`);
    await face.load();
    document.fonts.add(face);
  } catch { /* ignore — system fonts like Arial don't need loading */ }
}

function saveUserPresets(presets: Preset[]) {
  localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(presets.filter(p => !p.builtin)));
}

interface Props {
  project: Project;
  projects: Project[];
  onProjectUpdate: (updates: Partial<Project>) => void;
  onSelectProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onNewVideo: () => void;
}

export const EditorPage: React.FC<Props> = ({
  project, projects,
  onProjectUpdate, onSelectProject, onDeleteProject, onNewVideo,
}) => {
  const [presets,   setPresets]   = useState<Preset[]>(() => loadPresets());
  const [allFonts,  setAllFonts]  = useState<CustomFont[]>([]);
  const [params,    setParams]    = useState<CaptionParams>({
    animationType: 'pop', highlightColor: '#feff06', ...project.params,
  });
  const [words,   setWords]     = useState(project.words);
  const [activePresetId, setActivePresetId] = useState<string | null>(() => {
    const loaded = loadPresets();
    return findMatchingPreset({ animationType: 'pop', highlightColor: '#feff06', ...project.params }, loaded);
  });
  const [tab, setTab]           = useState<'style' | 'transcript'>('style');
  const [currentTime, setCurrentTime] = useState(0);
  const playerRef               = useRef<PlayerRef>(null);
  const [styleCreatorOpen, setStyleCreatorOpen] = useState(false);

  // Undo history
  const undoHistory  = useRef<Snapshot[]>([]);
  const undoPending  = useRef<Snapshot | null>(null);
  const undoTimer    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoRef      = useRef<() => void>(() => {});
  const [rendering, setRendering]   = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [saving, setSaving]         = useState(false);
  const [error,  setError]          = useState<string | null>(null);
  const [saved,  setSaved]          = useState(false);

  // Fetch full font list from server on mount
  useEffect(() => {
    fetch('/api/fonts')
      .then(r => r.json())
      .then((fonts: CustomFont[]) => setAllFonts(fonts))
      .catch(() => {/* dev server may not be running */});
  }, []);

  // Load the currently selected font into the browser whenever it changes
  useEffect(() => {
    const f = allFonts.find(f => f.family === params.fontFamily);
    if (f) loadFontInBrowser(f.family, f.file);
  }, [params.fontFamily, allFonts]);

  const recordChange = useCallback((currentParams: CaptionParams, currentWords: Word[]) => {
    if (!undoPending.current) undoPending.current = { params: currentParams, words: currentWords };
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => {
      if (undoPending.current) {
        undoHistory.current = [...undoHistory.current.slice(-49), undoPending.current];
        undoPending.current = null;
      }
    }, 500);
  }, []);

  undoRef.current = () => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    const snapshot = undoPending.current ?? (undoHistory.current.length > 0 ? undoHistory.current.pop()! : null);
    undoPending.current = null;
    if (!snapshot) return;
    setParams(snapshot.params);
    setWords(snapshot.words);
    setActivePresetId(null);
    onProjectUpdate({ params: snapshot.params, words: snapshot.words });
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key !== 'z' || e.shiftKey) return;
      const tag = (document.activeElement as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      e.preventDefault();
      undoRef.current();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const saveProgress = () => {
    onProjectUpdate({ words, params });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const updateParams = (p: CaptionParams) => {
    recordChange(params, words);
    setParams(p);
    onProjectUpdate({ params: p });
  };

  const handleWordsChange = (w: typeof words) => {
    recordChange(params, words);
    setWords(w);
    onProjectUpdate({ words: w });
  };

  const render = async () => {
    setRendering(true); setDownloadUrl(null); setError(null);
    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoSrc: project.videoSrc, words, params,
          durationInFrames: project.durationInFrames, fps: project.fps,
          // Pass only the active font so Remotion can load it; built-ins are hardcoded in Captions.tsx
          customFonts: allFonts.filter(f => f.family === params.fontFamily),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { url } = await res.json();
      setDownloadUrl(url);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Render failed');
    } finally { setRendering(false); }
  };

  const saveAs = async () => {
    if (!downloadUrl) return;
    setSaving(true); setError(null);
    try {
      const blob = await fetch(downloadUrl).then(r => r.blob());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const picker = (window as any).showSaveFilePicker;
      if (picker) {
        const handle = await picker({
          suggestedName: `${project.name}_captioned.mp4`,
          types: [{ description: 'MP4 Video', accept: { 'video/mp4': ['.mp4'] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${project.name}_captioned.mp4`;
        a.click();
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'AbortError') setError('Save failed: ' + e.message);
    } finally { setSaving(false); }
  };

  const savePreset = (name: string, p: CaptionParams) => {
    const id   = `preset_${Date.now()}`;
    const next = [...presets, { id, name, params: p }];
    setPresets(next); saveUserPresets(next);
    updateParams(p);
    setActivePresetId(id);
  };

  const deletePreset = (id: string) => {
    const next = presets.filter(p => p.id !== id);
    setPresets(next); saveUserPresets(next);
    if (activePresetId === id) setActivePresetId(null);
  };

  const handleFontUploaded = (font: CustomFont) => {
    setAllFonts(prev => {
      const next = [...prev.filter(f => f.family !== font.family), font]
        .sort((a, b) => a.family.localeCompare(b.family));
      return next;
    });
    loadFontInBrowser(font.family, font.file);
  };

  const handleImportFonts = async () => {
    await fetch('/api/import-system-fonts', { method: 'POST' });
    // Refresh the full font list after import
    const fonts: CustomFont[] = await fetch('/api/fonts').then(r => r.json());
    setAllFonts(fonts);
  };

  return (
    <div style={{
      display: 'flex', height: '100vh',
      background: 'var(--bg)', color: 'var(--text-1)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", system-ui, sans-serif',
      overflow: 'hidden',
    }}>
      {/* ── Left: project history ── */}
      <ProjectHistory
        projects={projects}
        activeId={project.id}
        onSelect={onSelectProject}
        onDelete={onDeleteProject}
        onNewVideo={onNewVideo}
      />

      {/* ── Centre: video preview ── */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: 24, overflow: 'hidden',
        minWidth: 0,
      }}>
        <Player
          ref={playerRef}
          component={CaptionVideo}
          inputProps={{ videoSrc: project.videoSrc, words, ...params }}
          durationInFrames={project.durationInFrames}
          fps={project.fps}
          compositionWidth={1080}
          compositionHeight={1920}
          style={{ height: 'calc(100vh - 48px)', aspectRatio: '9/16', borderRadius: 14, overflow: 'hidden' }}
          controls
          clickToPlay
          onTimeUpdate={e => setCurrentTime(e.detail.frame / project.fps)}
        />
      </div>

      {/* ── Style Creator Modal ── */}
      {styleCreatorOpen && (
        <StyleCreatorModal
          initialParams={params}
          allFonts={allFonts}
          onFontUploaded={handleFontUploaded}
          onImportFonts={handleImportFonts}
          onSave={(name, p) => { savePreset(name, p); setStyleCreatorOpen(false); }}
          onClose={() => setStyleCreatorOpen(false)}
        />
      )}

      {/* ── Right: caption controls ── */}
      <div style={{
        width: 284, background: 'var(--bg-panel)',
        borderLeft: '1px solid var(--border-sub)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden', flexShrink: 0,
      }}>
        <div style={{ padding: '14px 14px 0', flexShrink: 0 }}>
          <div style={{
            fontSize: 10, fontWeight: 600, color: 'var(--text-4)',
            textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 12,
          }}>
            {project.name}
          </div>

          {/* Pill tabs */}
          <div style={{
            display: 'flex', gap: 2,
            background: 'var(--tab-bg)', borderRadius: 9, padding: 3,
          }}>
            {(['style', 'transcript'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex: 1, padding: '6px 0', border: 'none', cursor: 'pointer',
                fontSize: 12, fontWeight: 500, borderRadius: 7,
                background: tab === t ? 'var(--tab-active)' : 'transparent',
                color: tab === t ? 'var(--tab-active-text)' : 'var(--tab-muted-text)',
                transition: 'all 0.15s', textTransform: 'capitalize', letterSpacing: '-0.01em',
              }}>
                {t}
              </button>
            ))}
          </div>

          <div style={{ height: 1, background: 'var(--border-sub)', margin: '12px 0 0' }} />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 12px' }}>
          {tab === 'style' ? (
            <>
              <PresetPicker
                presets={presets}
                activeId={activePresetId}
                onSelect={p => { updateParams(p.params); setActivePresetId(p.id); }}
                onCreateStyle={() => setStyleCreatorOpen(true)}
                onDelete={deletePreset}
              />
              <div style={{ height: 1, background: 'var(--border-sub)', margin: '12px 0' }} />
              <Controls
                params={params}
                onChange={p => { updateParams(p); setActivePresetId(null); }}
                allFonts={allFonts}
                onFontUploaded={handleFontUploaded}
                onImportFonts={handleImportFonts}
              />
            </>
          ) : (
            <TranscriptEditor words={words} onChange={handleWordsChange} currentTime={currentTime} />
          )}
        </div>

        {/* ── Render footer ── */}
        <div style={{
          flexShrink: 0,
          borderTop: '1px solid var(--border-sub)',
          padding: '12px 14px',
          display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          {error && (
            <div style={{
              padding: '7px 10px', borderRadius: 8,
              border: '1px solid var(--error-border)', background: 'var(--error-bg)',
              color: 'var(--error)', fontSize: 11, lineHeight: 1.4,
            }}>
              {error}
            </div>
          )}

          {downloadUrl && (
            <button
              onClick={saveAs}
              disabled={saving}
              style={{
                width: '100%', padding: '9px 0', borderRadius: 8,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                color: 'var(--text-2)',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontWeight: 500, fontSize: 13, letterSpacing: '-0.01em',
                opacity: saving ? 0.65 : 1, transition: 'all 0.15s',
              }}
              onMouseEnter={e => { if (!saving) { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent-border)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-1)'; } }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-2)'; }}
            >
              {saving ? 'Saving…' : '✓ Save As…'}
            </button>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={saveProgress}
              style={{
                flex: 1, padding: '10px 0', borderRadius: 8,
                background: saved ? 'var(--accent-dim)' : 'var(--bg-input)',
                border: `1px solid ${saved ? 'var(--accent-border)' : 'var(--border)'}`,
                color: saved ? 'var(--accent-text)' : 'var(--text-2)',
                cursor: 'pointer', fontWeight: 500, fontSize: 13,
                letterSpacing: '-0.01em', transition: 'all 0.2s',
              }}
            >
              {saved ? '✓ Saved' : 'Save'}
            </button>

            <button
              onClick={render}
              disabled={rendering}
              style={{
                flex: 1, padding: '10px 0', borderRadius: 8, border: 'none',
                background: rendering ? 'rgba(254,255,6,0.45)' : '#feff06',
                color: '#000', cursor: rendering ? 'not-allowed' : 'pointer',
                fontWeight: 600, fontSize: 13, letterSpacing: '-0.01em',
                transition: 'box-shadow 0.2s',
                boxShadow: rendering ? 'none' : 'var(--accent-btn-glow)',
              }}
              onMouseEnter={e => { if (!rendering) (e.currentTarget as HTMLButtonElement).style.boxShadow = 'var(--accent-btn-hover)'; }}
              onMouseLeave={e => { if (!rendering) (e.currentTarget as HTMLButtonElement).style.boxShadow = rendering ? 'none' : 'var(--accent-btn-glow)'; }}
            >
              {rendering ? 'Rendering…' : 'Export'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
