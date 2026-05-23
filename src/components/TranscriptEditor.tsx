import React, { useState } from 'react';
import type { Word } from '../types';

const PAUSE_THRESHOLD = 0.7;
const MAX_PER_BLOCK   = 4;

interface Block { words: Word[]; startTime: number; endTime: number }

function buildBlocks(words: Word[]): Block[] {
  const result: Block[] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const prev  = cur[cur.length - 1];
    const pause = prev && (w.start - prev.end) > PAUSE_THRESHOLD;
    const full  = cur.length >= MAX_PER_BLOCK;
    const sent  = prev && /[.!?]$/.test(prev.word.trim());
    if ((pause || full || sent) && cur.length > 0) {
      result.push({ words: cur, startTime: cur[0].start, endTime: cur[cur.length - 1].end });
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length > 0)
    result.push({ words: cur, startTime: cur[0].start, endTime: cur[cur.length - 1].end });
  return result;
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

function blockText(b: Block) { return b.words.map(w => w.word).join(' '); }

interface Props { words: Word[]; onChange: (w: Word[]) => void; currentTime?: number }

export const TranscriptEditor: React.FC<Props> = ({ words, onChange, currentTime = 0 }) => {
  const blocks = buildBlocks(words);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft,   setDraft]   = useState('');

  const startEdit = (i: number) => { setEditing(i); setDraft(blockText(blocks[i])); };

  const save = (i: number) => {
    const block = blocks[i];
    const parts = draft.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) { setEditing(null); return; }

    const duration = block.endTime - block.startTime;
    const tpw      = duration / parts.length;
    const newWords: Word[] = parts.map((word, j) => ({
      word,
      start: +(block.startTime + j * tpw).toFixed(3),
      end:   +(block.startTime + (j + 1) * tpw).toFixed(3),
    }));

    let offset = 0;
    for (let b = 0; b < i; b++) offset += blocks[b].words.length;
    onChange([...words.slice(0, offset), ...newWords, ...words.slice(offset + block.words.length)]);
    setEditing(null);
  };

  const isActive = (b: Block) => currentTime >= b.startTime && currentTime <= b.endTime + 0.4;

  return (
    <div style={{ padding: '0 2px' }}>
      <p style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 14, lineHeight: 1.6, letterSpacing: '-0.01em' }}>
        Click any block to edit. Timing redistributes evenly.
      </p>
      {blocks.map((b, i) => {
        const active = isActive(b);
        return (
          <div key={i}
            onClick={() => editing !== i && startEdit(i)}
            style={{
              marginBottom: 5, borderRadius: 10,
              border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
              background: active ? 'var(--accent-dim)' : 'var(--bg-card)',
              padding: '8px 12px',
              cursor: editing === i ? 'text' : 'pointer',
              transition: 'border-color 0.15s, background 0.15s',
            }}
          >
            <div style={{ fontSize: 10, color: 'var(--text-3)', marginBottom: 5, letterSpacing: '0.03em' }}>
              {fmt(b.startTime)} → {fmt(b.endTime)}
            </div>
            {editing === i ? (
              <div>
                <textarea
                  autoFocus
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(i); } if (e.key === 'Escape') setEditing(null); }}
                  style={{
                    width: '100%', background: 'var(--bg-input)', color: 'var(--text-1)',
                    border: '1px solid var(--accent-border)',
                    borderRadius: 7, padding: '6px 8px', fontSize: 13,
                    fontFamily: 'inherit', resize: 'none', outline: 'none', minHeight: 52,
                    letterSpacing: '-0.01em', lineHeight: 1.5,
                  }}
                  rows={2}
                />
                <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
                  <button onClick={() => save(i)} style={{
                    flex: 1, background: '#feff06', color: '#000', border: 'none',
                    borderRadius: 7, padding: '5px 0', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                  }}>
                    Save ↵
                  </button>
                  <button onClick={() => setEditing(null)} style={{
                    flex: 1, background: 'var(--bg-input)', color: 'var(--text-3)',
                    border: '1px solid var(--border)',
                    borderRadius: 7, padding: '5px 0', fontSize: 12, cursor: 'pointer',
                  }}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div style={{
                fontSize: 13, lineHeight: 1.5, letterSpacing: '-0.01em',
                color: active ? 'var(--accent-text)' : 'var(--text-2)',
              }}>
                {blockText(b)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
