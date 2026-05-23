import React from 'react';
import type { Preset } from '../presets';

interface Props {
  presets: Preset[];
  activeId: string | null;
  onSelect: (p: Preset) => void;
  onCreateStyle: () => void;
  onDelete: (id: string) => void;
}

export const PresetPicker: React.FC<Props> = ({ presets, activeId, onSelect, onCreateStyle, onDelete }) => (
  <div style={{ marginBottom: 4 }}>
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
      <span style={{
        fontSize: 10, color: 'var(--text-3)',
        textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 600, flex: 1,
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        Styles
        {!activeId && (
          <button
            onClick={onCreateStyle}
            title="Save current settings as a new style"
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 9, fontWeight: 700, letterSpacing: '0.06em',
              background: 'var(--bg-input)', color: 'var(--text-3)',
              border: '1px solid var(--border)',
              borderRadius: 4, padding: '2px 6px',
              cursor: 'pointer', transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent-border)';
              (e.currentTarget as HTMLButtonElement).style.color = 'var(--accent-text)';
              (e.currentTarget as HTMLButtonElement).style.background = 'var(--accent-dim)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
              (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)';
              (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-input)';
            }}
          >
            CUSTOM · Save as…
          </button>
        )}
      </span>
      <button
        onClick={onCreateStyle}
        style={{
          fontSize: 11, color: 'var(--accent-text)',
          background: 'var(--accent-dim)',
          border: '1px solid var(--accent-border)',
          borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontWeight: 500,
          transition: 'all 0.15s',
        }}
      >
        + Create
      </button>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {presets.map(p => {
        const active = p.id === activeId;
        return (
          <div key={p.id} style={{ position: 'relative' }}>
            <button
              onClick={() => onSelect(p)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                background: active ? 'var(--accent-dim)' : 'var(--bg-card)',
                border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                borderRadius: 10, padding: '10px 12px', cursor: 'pointer',
                textAlign: 'left', width: '100%', transition: 'all 0.15s',
              }}
              onMouseEnter={e => {
                if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-input)';
              }}
              onMouseLeave={e => {
                if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-card)';
              }}
            >
              <div style={{
                width: 24, height: 24, borderRadius: 6, flexShrink: 0,
                background: p.params.activeColor,
                boxShadow: `0 0 8px ${p.params.glowColor}55`,
              }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 13, fontWeight: 500, letterSpacing: '-0.01em',
                  color: active ? 'var(--accent-text)' : 'var(--text-2)',
                }}>
                  {p.name}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                  {p.params.fontFamily} · {p.params.fontSize}px
                </div>
              </div>
              {active && (
                <div style={{
                  fontSize: 9, fontWeight: 700,
                  background: 'var(--badge-bg)', color: 'var(--badge-text)',
                  borderRadius: 4, padding: '2px 5px', letterSpacing: '0.06em', flexShrink: 0,
                }}>
                  ON
                </div>
              )}
            </button>
            {!p.builtin && (
              <button
                onClick={e => { e.stopPropagation(); onDelete(p.id); }}
                title="Delete style"
                style={{
                  position: 'absolute', top: 8, right: 8,
                  background: 'none', border: 'none', color: 'var(--text-4)', fontSize: 12,
                  cursor: 'pointer', lineHeight: 1, padding: '2px 4px', transition: 'color 0.15s',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--error)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-4)'; }}
              >
                ✕
              </button>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
