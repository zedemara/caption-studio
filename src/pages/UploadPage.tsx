import React, { useRef, useState } from 'react';
import type { Word } from '../types';

const LANGUAGES = [
  { code: '',    label: 'Auto-detect' },
  { code: 'en',  label: 'English' },
  { code: 'es',  label: 'Spanish' },
  { code: 'fr',  label: 'French' },
  { code: 'de',  label: 'German' },
  { code: 'it',  label: 'Italian' },
  { code: 'pt',  label: 'Portuguese' },
  { code: 'nl',  label: 'Dutch' },
  { code: 'ru',  label: 'Russian' },
  { code: 'ja',  label: 'Japanese' },
  { code: 'ko',  label: 'Korean' },
  { code: 'zh',  label: 'Chinese' },
  { code: 'ar',  label: 'Arabic' },
  { code: 'hi',  label: 'Hindi' },
  { code: 'tr',  label: 'Turkish' },
  { code: 'pl',  label: 'Polish' },
  { code: 'sv',  label: 'Swedish' },
  { code: 'no',  label: 'Norwegian' },
  { code: 'da',  label: 'Danish' },
  { code: 'fi',  label: 'Finnish' },
  { code: 'uk',  label: 'Ukrainian' },
  { code: 'he',  label: 'Hebrew' },
  { code: 'id',  label: 'Indonesian' },
];

interface Props {
  onDone: (videoSrc: string, words: Word[], fps: number, durationInFrames: number, name: string) => void;
  onBack?: () => void;
}

type Status = 'idle' | 'ready' | 'uploading' | 'transcribing' | 'error';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UploadPage: React.FC<Props> = ({ onDone, onBack }) => {
  const [status,   setStatus]   = useState<Status>('idle');
  const [file,     setFile]     = useState<File | null>(null);
  const [language, setLanguage] = useState('');
  const [message,  setMessage]  = useState('');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    setStatus('ready');
    setMessage('');
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    pickFile(e.dataTransfer.files[0]);
  };

  const startTranscription = async () => {
    if (!file) return;
    const name = file.name.replace(/\.[^.]+$/, '');
    try {
      setStatus('uploading');
      setMessage('Uploading video…');
      const fd = new FormData();
      fd.append('video', file);
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
      if (!uploadRes.ok) throw new Error(await uploadRes.text());
      const { videoSrc, fps, durationInFrames } = await uploadRes.json();

      setStatus('transcribing');
      setMessage(language
        ? `Transcribing in ${LANGUAGES.find(l => l.code === language)?.label}…`
        : 'Transcribing — auto-detecting language…'
      );
      const txRes = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoSrc, language: language || undefined }),
      });
      if (!txRes.ok) throw new Error(await txRes.text());
      const { words } = await txRes.json();
      onDone(videoSrc, words, fps, durationInFrames, name);
    } catch (e: unknown) {
      setStatus('error');
      setMessage(e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const busy = status === 'uploading' || status === 'transcribing';

  const selectStyle: React.CSSProperties = {
    width: '100%', background: 'var(--bg-input)', color: 'var(--text-1)',
    border: '1px solid var(--border)', borderRadius: 9,
    padding: '9px 12px', fontSize: 14, outline: 'none', cursor: 'pointer',
    appearance: 'none', WebkitAppearance: 'none',
  };

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100vh',
      background: 'var(--bg)',
      backgroundImage: [
        'radial-gradient(ellipse 70% 50% at 15% 100%, var(--blob-1) 0%, transparent 60%)',
        'radial-gradient(ellipse 55% 40% at 85% 0%,   var(--blob-2) 0%, transparent 55%)',
      ].join(', '),
    }}>
      {/* Brand */}
      <div style={{ marginBottom: 44, textAlign: 'center', animation: 'fadeIn 0.4s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8, background: '#feff06',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 15, fontWeight: 800, color: '#000',
            boxShadow: 'var(--logo-shadow)', flexShrink: 0,
          }}>C</div>
          <h1 style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--text-1)' }}>
            Caption Studio
          </h1>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-3)', letterSpacing: '-0.01em' }}>
          AI-powered karaoke captions for your videos
        </p>
      </div>

      {/* ── Step 1: drop zone ── */}
      {status === 'idle' && (
        <div
          onDrop={onDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => inputRef.current?.click()}
          style={{
            width: 400, padding: '44px 40px', borderRadius: 20,
            border: `1px solid ${dragOver ? 'var(--accent-border)' : 'var(--border)'}`,
            background: dragOver ? 'var(--accent-dim)' : 'var(--bg-card)',
            backdropFilter: 'blur(12px)',
            cursor: 'pointer', textAlign: 'center',
            transition: 'border-color 0.2s, background 0.2s',
            boxShadow: 'var(--card-shadow)',
            animation: 'fadeIn 0.4s ease 0.08s both',
          }}
        >
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px', fontSize: 22, color: 'var(--text-3)',
          }}>↑</div>
          <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-2)', marginBottom: 6, letterSpacing: '-0.02em' }}>
            Drop your video here
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 22 }}>
            or click to browse files
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '4px 12px', borderRadius: 100,
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.05em',
          }}>
            MP4 · MOV · MKV
          </div>
          <input ref={inputRef} type="file" accept="video/*" style={{ display: 'none' }}
            onChange={e => pickFile(e.target.files?.[0])} />
        </div>
      )}

      {/* ── Step 2: language + confirm ── */}
      {status === 'ready' && file && (
        <div style={{
          width: 400, borderRadius: 20,
          border: '1px solid var(--border)', background: 'var(--bg-card)',
          backdropFilter: 'blur(12px)',
          boxShadow: 'var(--card-shadow)',
          overflow: 'hidden',
          animation: 'fadeIn 0.25s ease',
        }}>
          {/* File info */}
          <div style={{
            padding: '20px 24px 18px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10, flexShrink: 0,
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, color: 'var(--text-3)',
            }}>▶</div>
            <div style={{ minWidth: 0 }}>
              <div style={{
                fontSize: 14, fontWeight: 500, color: 'var(--text-1)',
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>
                {file.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                {formatBytes(file.size)}
              </div>
            </div>
            <button
              onClick={() => { setFile(null); setStatus('idle'); }}
              style={{
                marginLeft: 'auto', flexShrink: 0,
                background: 'none', border: 'none', color: 'var(--text-3)',
                cursor: 'pointer', fontSize: 14, padding: '4px',
                transition: 'color 0.15s', lineHeight: 1,
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-1)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)'; }}
              title="Change file"
            >✕</button>
          </div>

          {/* Language picker */}
          <div style={{ padding: '20px 24px 24px' }}>
            <label style={{
              display: 'block', fontSize: 11, fontWeight: 600,
              color: 'var(--text-3)', textTransform: 'uppercase',
              letterSpacing: '0.08em', marginBottom: 8,
            }}>
              Language
            </label>
            <div style={{ position: 'relative', marginBottom: 20 }}>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value)}
                style={selectStyle}
              >
                {LANGUAGES.map(l => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
              <span style={{
                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                pointerEvents: 'none', color: 'var(--text-3)', fontSize: 11,
              }}>▾</span>
            </div>

            <button
              onClick={startTranscription}
              style={{
                width: '100%', padding: '11px 0', borderRadius: 10, border: 'none',
                background: '#feff06', color: '#000',
                cursor: 'pointer', fontWeight: 600, fontSize: 14,
                letterSpacing: '-0.01em',
                boxShadow: 'var(--accent-btn-glow)',
                transition: 'box-shadow 0.2s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.boxShadow = 'var(--accent-btn-hover)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.boxShadow = 'var(--accent-btn-glow)'; }}
            >
              Start Transcription
            </button>
          </div>
        </div>
      )}

      {/* ── Processing spinner ── */}
      {busy && (
        <div style={{
          width: 400, padding: '48px 40px', borderRadius: 20,
          border: '1px solid var(--border)', background: 'var(--bg-card)',
          textAlign: 'center', animation: 'fadeIn 0.3s ease',
          boxShadow: 'var(--card-shadow)',
        }}>
          <div style={{
            width: 36, height: 36, margin: '0 auto 22px', borderRadius: '50%',
            border: '2px solid var(--spinner-track)', borderTopColor: '#feff06',
            animation: 'spin 0.85s linear infinite',
          }} />
          <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-2)', marginBottom: 6, letterSpacing: '-0.02em' }}>
            {status === 'uploading' ? 'Uploading…' : 'Transcribing…'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', letterSpacing: '-0.01em' }}>{message}</div>
        </div>
      )}

      {/* ── Error ── */}
      {status === 'error' && (
        <div style={{ width: 400, display: 'flex', flexDirection: 'column', gap: 12, animation: 'fadeIn 0.3s ease' }}>
          <div style={{
            padding: '12px 16px', borderRadius: 12,
            border: '1px solid var(--error-border)', background: 'var(--error-bg)',
            color: 'var(--error)', fontSize: 13,
          }}>
            {message}
          </div>
          <button
            onClick={() => { setStatus(file ? 'ready' : 'idle'); setMessage(''); }}
            style={{
              background: 'none', border: 'none', color: 'var(--text-3)',
              cursor: 'pointer', fontSize: 13, letterSpacing: '-0.01em',
            }}
          >
            ← Try again
          </button>
        </div>
      )}

      {/* ── Back to projects ── */}
      {onBack && (status === 'idle' || status === 'ready') && (
        <button
          onClick={onBack}
          style={{
            marginTop: 20, background: 'none', border: 'none',
            color: 'var(--text-3)', fontSize: 13, cursor: 'pointer',
            letterSpacing: '-0.01em', transition: 'color 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-2)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-3)'; }}
        >
          ← Back to projects
        </button>
      )}
    </div>
  );
};
