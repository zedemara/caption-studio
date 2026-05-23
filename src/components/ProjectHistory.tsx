import React, { useState } from 'react';
import type { Project } from '../types';

function timeAgo(ts: number): string {
  const diff  = Date.now() - ts;
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  < 1)  return 'Just now';
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days  < 7)  return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface Props {
  projects: Project[];
  activeId: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewVideo: () => void;
}

export const ProjectHistory: React.FC<Props> = ({ projects, activeId, onSelect, onDelete, onNewVideo }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div style={{
      width: 220, flexShrink: 0,
      background: 'var(--bg-panel)',
      borderRight: '1px solid var(--border-sub)',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '14px 12px 10px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{
            fontSize: 10, fontWeight: 600, color: 'var(--text-4)',
            textTransform: 'uppercase', letterSpacing: '0.12em',
          }}>
            Projects
          </span>
          <button
            onClick={onNewVideo}
            style={{
              padding: '3px 10px', borderRadius: 6,
              background: 'var(--accent-dim)',
              border: '1px solid var(--accent-border)',
              color: 'var(--accent-text)', fontSize: 11, fontWeight: 500,
              cursor: 'pointer', transition: 'all 0.15s',
            }}
          >
            + New
          </button>
        </div>
      </div>

      <div style={{ height: 1, background: 'var(--border-sub)', flexShrink: 0 }} />

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px' }}>
        {projects.length === 0 && (
          <div style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--text-4)', fontSize: 12 }}>
            No projects yet
          </div>
        )}
        {projects.map(p => {
          const active  = p.id === activeId;
          const hovered = p.id === hoveredId;
          return (
            <div
              key={p.id}
              onClick={() => onSelect(p.id)}
              onMouseEnter={() => setHoveredId(p.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                position: 'relative',
                padding: '8px 10px 8px 14px',
                borderRadius: 8, marginBottom: 2,
                cursor: 'pointer',
                background: active ? 'var(--accent-dim)' : hovered ? 'var(--bg-card)' : 'transparent',
                border: `1px solid ${active ? 'var(--accent-border)' : 'transparent'}`,
                transition: 'background 0.12s, border-color 0.12s',
              }}
            >
              {/* Left accent bar */}
              {active && (
                <div style={{
                  position: 'absolute', left: 3, top: '22%', height: '56%',
                  width: 2, borderRadius: 2,
                  background: 'var(--accent)',
                }} />
              )}

              <div style={{
                fontSize: 13, fontWeight: active ? 500 : 400,
                color: active ? 'var(--accent-text)' : 'var(--text-2)',
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                paddingRight: hovered ? 18 : 0,
                transition: 'padding 0.1s',
              }}>
                {p.name}
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>
                {timeAgo(p.updatedAt)}
              </div>

              {hovered && (
                <button
                  onClick={e => { e.stopPropagation(); onDelete(p.id); }}
                  title="Delete project"
                  style={{
                    position: 'absolute', right: 6, top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none',
                    color: 'var(--text-3)', fontSize: 12,
                    cursor: 'pointer', padding: '2px 4px', lineHeight: 1,
                    transition: 'color 0.15s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--error)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)'; }}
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
};
