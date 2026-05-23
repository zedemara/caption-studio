import React, { useState } from 'react';
import { Player } from '@remotion/player';
import { Controls } from './Controls';
import { CaptionPreview } from '../remotion/CaptionPreview';
import type { CaptionParams, CustomFont, Word } from '../types';

interface Props {
  initialParams: CaptionParams;
  allFonts?: CustomFont[];
  onFontUploaded?: (font: CustomFont) => void;
  onImportFonts?: () => Promise<void>;
  onSave: (name: string, params: CaptionParams) => void;
  onClose: () => void;
}

const PREVIEW_W = 236;
const PREVIEW_FPS = 30;

// Sample caption block — 4 words, 2 per line, cycling every ~3 s
const PREVIEW_WORDS: Word[] = [
  { word: 'YOUR',  start: 0.2,  end: 0.65 },
  { word: 'STYLE', start: 0.75, end: 1.2  },
  { word: 'LOOKS', start: 1.4,  end: 1.85 },
  { word: 'GREAT', start: 1.95, end: 2.4  },
];
const PREVIEW_DURATION = Math.ceil(3.0 * PREVIEW_FPS); // 90 frames — brief pause before loop

export const StyleCreatorModal: React.FC<Props> = ({
  initialParams, allFonts = [], onFontUploaded, onImportFonts, onSave, onClose,
}) => {
  const [params, setParams] = useState<CaptionParams>({ ...initialParams });
  const [name, setName] = useState('');

  const handleSave = () => {
    const n = name.trim();
    if (!n) return;
    onSave(n, params);
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.55)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
        animation: 'fadeIn 0.15s ease',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'var(--bg-panel)',
        border: '1px solid var(--border)',
        borderRadius: 20,
        width: '100%', maxWidth: 820,
        maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 32px 80px rgba(0,0,0,0.5)',
      }}>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center',
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-sub)',
          flexShrink: 0,
        }}>
          <span style={{
            fontWeight: 600, fontSize: 15, letterSpacing: '-0.02em',
            color: 'var(--text-1)', flex: 1,
          }}>
            Create Style
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              color: 'var(--text-3)', fontSize: 13, lineHeight: 1,
              width: 28, height: 28, borderRadius: 8,
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0 }}>

          {/* Live Preview column */}
          <div style={{
            width: 276, flexShrink: 0,
            padding: '20px 18px',
            borderRight: '1px solid var(--border-sub)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
            background: 'var(--bg)',
            overflowY: 'auto',
          }}>
            <div style={{
              fontSize: 10, color: 'var(--text-3)',
              textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 600,
              alignSelf: 'flex-start',
            }}>
              Live Preview
            </div>

            {/* Remotion Player — renders the real animation, loops automatically */}
            <div style={{ borderRadius: 14, overflow: 'hidden', flexShrink: 0, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
              <Player
                component={CaptionPreview}
                inputProps={{
                  videoSrc: '',
                  words: PREVIEW_WORDS,
                  customFonts: allFonts.filter(f => f.family === params.fontFamily),
                  ...params,
                }}
                durationInFrames={PREVIEW_DURATION}
                fps={PREVIEW_FPS}
                compositionWidth={1080}
                compositionHeight={1920}
                style={{
                  width: PREVIEW_W,
                  height: Math.round(PREVIEW_W * 16 / 9),
                  display: 'block',
                }}
                loop
                autoPlay
                clickToPlay
              />
            </div>

            <div style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'center', lineHeight: 1.5 }}>
              Click preview to pause / resume
            </div>
          </div>

          {/* Controls column */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '4px 12px' }}>
            <Controls
              params={params}
              onChange={setParams}
              allFonts={allFonts}
              onFontUploaded={onFontUploaded}
              onImportFonts={onImportFonts}
            />
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid var(--border-sub)',
          display: 'flex', gap: 8, alignItems: 'center',
          flexShrink: 0,
        }}>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleSave();
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Style name…"
            autoFocus
            style={{
              flex: 1, background: 'var(--bg-input)', color: 'var(--text-1)',
              border: '1px solid var(--border)', borderRadius: 9,
              padding: '9px 12px', fontSize: 13, outline: 'none',
              transition: 'border-color 0.15s',
            }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-border)'; }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          />
          <button
            onClick={onClose}
            style={{
              padding: '9px 16px', borderRadius: 9,
              background: 'var(--bg-input)', color: 'var(--text-2)',
              border: '1px solid var(--border)',
              fontSize: 13, fontWeight: 500, cursor: 'pointer',
              letterSpacing: '-0.01em',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            style={{
              padding: '9px 22px', borderRadius: 9,
              background: name.trim() ? '#feff06' : 'var(--bg-input)',
              color: name.trim() ? '#000' : 'var(--text-4)',
              border: 'none',
              fontSize: 13, fontWeight: 700,
              cursor: name.trim() ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s', letterSpacing: '-0.01em',
            }}
          >
            Save Style
          </button>
        </div>
      </div>
    </div>
  );
};
