import React, { useRef, useState } from 'react';
import type { CaptionParams, GlowType, AnimationType, CustomFont } from '../types';

// Fallback shown while /api/fonts loads
const FALLBACK_FONTS = ['InterBlack', 'ZTTalkBoldItalic', 'Montra', 'GothamBold', 'GothamMedium', 'Arial Black', 'Impact'];

const GLOW_TYPES: { value: GlowType; label: string }[] = [
  { value: 'none',  label: 'None' },
  { value: 'outer', label: 'Outer' },
  { value: 'inner', label: 'Inner' },
  { value: 'both',  label: 'Both' },
];

const ANIM_TYPES: { value: AnimationType; label: string; icon: string }[] = [
  { value: 'none',       label: 'None',       icon: '○' },
  { value: 'pop',        label: 'Pop',        icon: '◉' },
  { value: 'bounce',     label: 'Bounce',     icon: '⬇' },
  { value: 'slide',      label: 'Slide',      icon: '↑' },
  { value: 'typewriter', label: 'Typewriter', icon: '|' },
  { value: 'highlight',  label: 'Highlight',  icon: '■' },
];

interface Props {
  params: CaptionParams;
  onChange: (p: CaptionParams) => void;
  allFonts?: CustomFont[];
  onFontUploaded?: (font: CustomFont) => void;
  onImportFonts?: () => Promise<void>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{ marginBottom: open ? 4 : 0 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          width: '100%', background: 'none', border: 'none',
          cursor: 'pointer', padding: '10px 0 8px', textAlign: 'left',
          marginTop: 6,
        }}
      >
        <span style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 600 }}>
          {title}
        </span>
        <div style={{ flex: 1, height: 1, background: 'var(--section-line)' }} />
        <span style={{
          fontSize: 10, color: 'var(--text-3)',
          transform: open ? 'rotate(0deg)' : 'rotate(-90deg)',
          transition: 'transform 0.18s ease', display: 'inline-block', lineHeight: 1,
        }}>▾</span>
      </button>
      {open && <div style={{ paddingBottom: 4 }}>{children}</div>}
    </div>
  );
}

export const Controls: React.FC<Props> = ({ params, onChange, allFonts = [], onFontUploaded, onImportFonts }) => {
  const set = <K extends keyof CaptionParams>(k: K, v: CaptionParams[K]) =>
    onChange({ ...params, [k]: v });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);

  const fontNames = allFonts.length > 0
    ? allFonts.map(f => f.family)
    : FALLBACK_FONTS;

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('font', file);
      const res = await fetch('/api/upload-font', { method: 'POST', body: form });
      if (!res.ok) throw new Error(await res.text());
      const font: CustomFont = await res.json();
      onFontUploaded?.(font);
      set('fontFamily', font.family);
    } catch (err) {
      console.error('Font upload failed:', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const lbl: React.CSSProperties = {
    fontSize: 11, color: 'var(--text-3)', marginBottom: 8, display: 'block',
    textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500,
  };
  const row: React.CSSProperties = { marginBottom: 16 };

  const Slider = ({ k, min, max, step = 1 }: { k: keyof CaptionParams; min: number; max: number; step?: number }) => (
    <div style={row}>
      <label style={lbl}>
        {k.replace(/([A-Z])/g, ' $1')}
        <span style={{ color: 'var(--text-2)', float: 'right', textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>
          {params[k] as number}
        </span>
      </label>
      <input type="range" min={min} max={max} step={step}
        value={params[k] as number}
        onChange={e => set(k, parseFloat(e.target.value) as CaptionParams[typeof k])} />
    </div>
  );

  const Color = ({ k, label: l }: { k: keyof CaptionParams; label: string }) => (
    <div style={{ ...row, display: 'flex', alignItems: 'center', gap: 10 }}>
      <input type="color"
        value={params[k] as string}
        onChange={e => set(k, e.target.value as CaptionParams[typeof k])}
        style={{ width: 28, height: 28, border: 'none', borderRadius: 6, cursor: 'pointer', padding: 0, flexShrink: 0 }}
      />
      <span style={{ ...lbl, marginBottom: 0, flex: 1 }}>{l}</span>
      <code style={{ fontSize: 10, color: 'var(--code-color)', fontFamily: 'monospace' }}>{params[k] as string}</code>
    </div>
  );

  return (
    <div style={{ padding: '0 2px' }}>

      <Section title="Text">
        {/* Font select + upload */}
        <div style={row}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6, gap: 6 }}>
            <label style={{ ...lbl, marginBottom: 0, flex: 1 }}>
              Font
              {allFonts.length > 0 && (
                <span style={{ color: 'var(--text-4)', fontWeight: 400, marginLeft: 4 }}>
                  ({allFonts.length})
                </span>
              )}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              style={{ display: 'none' }}
              onChange={handleFontUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Upload a font file"
              style={{
                fontSize: 10, color: 'var(--text-3)', background: 'none', border: 'none',
                cursor: uploading ? 'not-allowed' : 'pointer', padding: '2px 0',
                opacity: uploading ? 0.5 : 1, transition: 'color 0.15s', whiteSpace: 'nowrap',
              }}
              onMouseEnter={e => { if (!uploading) (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-1)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)'; }}
            >
              {uploading ? 'Uploading…' : '+ Upload'}
            </button>
            {onImportFonts && (
              <button
                onClick={async () => { setImporting(true); await onImportFonts(); setImporting(false); }}
                disabled={importing}
                title="Import all fonts from this device"
                style={{
                  fontSize: 10, color: 'var(--text-3)', background: 'none', border: 'none',
                  cursor: importing ? 'not-allowed' : 'pointer', padding: '2px 0',
                  opacity: importing ? 0.5 : 1, transition: 'color 0.15s', whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => { if (!importing) (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-1)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)'; }}
              >
                {importing ? 'Importing…' : '+ Import All'}
              </button>
            )}
          </div>
          <select
            style={{
              width: '100%', background: 'var(--bg-input)', color: 'var(--text-2)',
              border: '1px solid var(--border)', borderRadius: 7,
              padding: '7px 10px', fontSize: 13, outline: 'none', cursor: 'pointer',
              appearance: 'none', WebkitAppearance: 'none',
            }}
            value={params.fontFamily}
            onChange={e => set('fontFamily', e.target.value)}
          >
            {fontNames.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <Slider k="fontSize" min={30} max={120} />
        <Color k="activeColor" label="Active colour" />
        <Color k="inactiveColor" label="Inactive colour" />
      </Section>

      <Section title="Stroke">
        <Slider k="strokeWidth" min={0} max={12} step={0.5} />
        <Color k="strokeColor" label="Stroke colour" />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 16 }}>
          <input type="checkbox" checked={params.strokeOuter} onChange={e => set('strokeOuter', e.target.checked)} />
          <span style={{ ...lbl, marginBottom: 0 }}>Outer stroke only</span>
        </label>
      </Section>

      <Section title="Glow">
        <div style={row}>
          <label style={lbl}>Type</label>
          <div style={{ display: 'flex', gap: 4 }}>
            {GLOW_TYPES.map(({ value, label: gl }) => {
              const active = params.glowType === value;
              return (
                <button key={value} onClick={() => set('glowType', value)} style={{
                  flex: 1, padding: '6px 0', fontSize: 11, fontWeight: 600, border: 'none',
                  borderRadius: 6, cursor: 'pointer',
                  background: active ? '#feff06' : 'var(--bg-input)',
                  color: active ? '#000' : 'var(--text-3)',
                  transition: 'all 0.15s',
                }}>{gl}</button>
              );
            })}
          </div>
        </div>
        <Color k="glowColor" label="Glow colour" />
        <Slider k="glowStrength" min={0} max={40} step={0.5} />
        <Slider k="glowOpacity" min={0} max={1} step={0.01} />
      </Section>

      <Section title="Shadow">
        <Slider k="shadowOpacity" min={0} max={1} step={0.01} />
        <Slider k="shadowOffsetX" min={-20} max={20} step={0.5} />
        <Slider k="shadowOffsetY" min={-20} max={20} step={0.5} />
        <Slider k="shadowBlur" min={0} max={20} step={0.5} />
      </Section>

      <Section title="Animation">
        {/* Animation type grid */}
        <div style={{ ...row, marginBottom: 12 }}>
          <label style={lbl}>Entrance</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            {ANIM_TYPES.map(({ value, label: al, icon }) => {
              const active = params.animationType === value;
              return (
                <button
                  key={value}
                  onClick={() => set('animationType', value)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    gap: 3, padding: '7px 4px',
                    background: active ? '#feff06' : 'var(--bg-input)',
                    color: active ? '#000' : 'var(--text-3)',
                    border: active ? 'none' : '1px solid var(--border)',
                    borderRadius: 8, cursor: 'pointer', fontSize: 10, fontWeight: 600,
                    transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontSize: 14, lineHeight: 1 }}>{icon}</span>
                  {al}
                </button>
              );
            })}
          </div>
        </div>

        {/* Highlight color — only when highlight is selected */}
        {params.animationType === 'highlight' && (
          <Color k="highlightColor" label="Highlight colour" />
        )}

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 16 }}>
          <input type="checkbox" checked={params.wordReveal} onChange={e => set('wordReveal', e.target.checked)} />
          <span style={{ ...lbl, marginBottom: 0 }}>Fade as spoken</span>
        </label>
        <Slider k="wordScale" min={1} max={2} step={0.05} />
        <Slider k="letterSpacingExpand" min={0} max={1} step={0.01} />
      </Section>

      <Section title="Layout">
        <Slider k="bottomPercent" min={0} max={80} />
      </Section>

      <div style={{ height: 24 }} />
    </div>
  );
};
