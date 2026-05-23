import React from 'react';
import {
  AbsoluteFill, useCurrentFrame, interpolate, Easing,
  Sequence, staticFile, OffthreadVideo, Audio,
} from 'remotion';

const VIDEO_SRC = staticFile('screen-recording2.mov');
const FPS = 30;

// ── Timing ─────────────────────────────────────────────────────────────────────
const s = (sec: number) => sec * FPS | 0;

const TITLE_DUR = s(1.8);   // intro slide per section
const FADE      = 12;        // crossfade frames

const INTRO_DUR      = s(2.5);
const UPLOAD_DUR     = s(5.5);
const PREVIEW_DUR    = s(4);
const PRESET_DUR     = s(6);
const STYLE_DUR      = s(6);
const TRANSCRIPT_DUR = s(5.5);
const RENDER_DUR     = s(5.5);
const OUTRO_DUR      = s(2.5);

export const PREVIEW_FRAMES =
  INTRO_DUR + UPLOAD_DUR + PREVIEW_DUR + PRESET_DUR +
  STYLE_DUR + TRANSCRIPT_DUR + RENDER_DUR + OUTRO_DUR;

const T_INTRO      = 0;
const T_UPLOAD     = T_INTRO      + INTRO_DUR;
const T_PREVIEW    = T_UPLOAD     + UPLOAD_DUR;
const T_PRESET     = T_PREVIEW    + PREVIEW_DUR;
const T_STYLE      = T_PRESET     + PRESET_DUR;
const T_TRANSCRIPT = T_STYLE      + STYLE_DUR;
const T_RENDER     = T_TRANSCRIPT + TRANSCRIPT_DUR;
const T_OUTRO      = T_RENDER     + RENDER_DUR;

// ── Source clip start frames ───────────────────────────────────────────────────
const CLIPS = {
  upload:       0,
  preview:      186 * 30,
  presetClick:  192 * 30,
  presetResult: 194 * 30,
  styleLeft:    205 * 30,
  styleRight:   208 * 30,
  transcript:   231 * 30,
  renderStart:  245 * 30,
  renderDone:   308 * 30,
};

// ── Utils ──────────────────────────────────────────────────────────────────────
const eOut   = Easing.out(Easing.cubic);
const eInOut = Easing.inOut(Easing.cubic);

function sectionOp(f: number, start: number, dur: number, fi = 12, fo = 12) {
  return interpolate(f,
    [start, start + fi, start + dur - fo, start + dur],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
}

// ── Font face declarations ─────────────────────────────────────────────────────
const FONTS = `
  @font-face {
    font-family: 'GothamBold';
    src: url('${staticFile('fonts/GothamBold.otf')}') format('opentype');
  }
  @font-face {
    font-family: 'GothamMedium';
    src: url('${staticFile('fonts/GothamMedium.ttf')}') format('truetype');
  }
  @font-face {
    font-family: 'ZTTalkBoldItalic';
    src: url('${staticFile('fonts/ZTTalk-BoldItalic.otf')}') format('opentype');
  }
`;

// ── Section intro slide (shown before each recording clip) ─────────────────────
const SectionIntro: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const f = useCurrentFrame();
  const op = interpolate(f, [0, 14], [0, 1], { extrapolateRight: 'clamp', easing: eOut });
  const x  = interpolate(f, [0, 14], [-28, 0], { extrapolateRight: 'clamp', easing: eOut });

  return (
    <AbsoluteFill style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 120px' }}>
      <div style={{ opacity: op, transform: `translateX(${x}px)`, display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ width: 4, background: '#f97316', borderRadius: 2, alignSelf: 'stretch', flexShrink: 0 }} />
        <div>
          <div style={{
            fontFamily: 'GothamBold, system-ui, sans-serif',
            fontSize: 52, color: '#fafafa', letterSpacing: '-0.01em', lineHeight: 1.1,
          }}>{title}</div>
          {subtitle && (
            <div style={{
              fontFamily: 'GothamMedium, system-ui, sans-serif',
              fontSize: 22, color: '#71717a', marginTop: 10, letterSpacing: '0.01em',
            }}>{subtitle}</div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Full-screen clip with optional zoom ────────────────────────────────────────
const FullClip: React.FC<{
  startFrom: number;
  zoom?: { from: number; to: number; originX: string; originY: string };
  frame: number;
}> = ({ startFrom, zoom, frame }) => {
  const scale = zoom
    ? interpolate(frame, [zoom.from, zoom.to], [1, 2.6],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eInOut })
    : 1;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <OffthreadVideo
        src={VIDEO_SRC}
        startFrom={startFrom}
        style={{
          width: '100%', height: '100%',
          objectFit: 'cover', objectPosition: 'left top',
          transform: `scale(${scale})`,
          transformOrigin: zoom ? `${zoom.originX} ${zoom.originY}` : 'center center',
        }}
      />
    </AbsoluteFill>
  );
};

// ── Section that fades from intro slide → recording clip ───────────────────────
const SectionClip: React.FC<{
  title: string; subtitle?: string; startFrom: number;
  zoom?: { from: number; to: number; originX: string; originY: string };
}> = ({ title, subtitle, startFrom, zoom }) => {
  const f = useCurrentFrame();
  const introOp = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
  const clipOp = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });

  return (
    <AbsoluteFill>
      <div style={{ opacity: clipOp, position: 'absolute', inset: 0 }}>
        <FullClip startFrom={startFrom} frame={f} zoom={zoom} />
      </div>
      <div style={{ opacity: introOp, position: 'absolute', inset: 0 }}>
        <SectionIntro title={title} subtitle={subtitle} />
      </div>
    </AbsoluteFill>
  );
};

// ── Split-screen section: intro → split clip ───────────────────────────────────
const SectionSplit: React.FC<{
  title: string; subtitle?: string;
  leftStart: number; rightStart: number;
  leftLabel?: string; rightLabel?: string;
}> = ({ title, subtitle, leftStart, rightStart, leftLabel, rightLabel }) => {
  const f = useCurrentFrame();
  const introOp = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
  const clipOp = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
  const labelOp = interpolate(f, [TITLE_DUR + 8, TITLE_DUR + 26], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      {/* Recording split */}
      <div style={{ opacity: clipOp, position: 'absolute', inset: 0, display: 'flex' }}>
        <div style={{ width: '55%', height: '100%', overflow: 'hidden' }}>
          <OffthreadVideo src={VIDEO_SRC} startFrom={leftStart}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'left top' }} />
        </div>
        <div style={{ width: 1, background: '#3f3f46', flexShrink: 0 }} />
        <div style={{ flex: 1, height: '100%', overflow: 'hidden' }}>
          <OffthreadVideo src={VIDEO_SRC} startFrom={rightStart}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'right top' }} />
        </div>
        {/* Bottom labels */}
        {leftLabel && (
          <div style={{ position: 'absolute', bottom: 32, left: 36, opacity: labelOp }}>
            <span style={{
              fontFamily: 'GothamMedium, system-ui, sans-serif',
              fontSize: 11, color: '#a1a1aa', letterSpacing: '0.14em', textTransform: 'uppercase',
              background: 'rgba(9,9,11,0.85)', padding: '4px 12px', borderRadius: 6,
              border: '1px solid #3f3f46',
            }}>{leftLabel}</span>
          </div>
        )}
        {rightLabel && (
          <div style={{ position: 'absolute', bottom: 32, right: 36, opacity: labelOp }}>
            <span style={{
              fontFamily: 'GothamMedium, system-ui, sans-serif',
              fontSize: 11, color: '#a1a1aa', letterSpacing: '0.14em', textTransform: 'uppercase',
              background: 'rgba(9,9,11,0.85)', padding: '4px 12px', borderRadius: 6,
              border: '1px solid #3f3f46',
            }}>{rightLabel}</span>
          </div>
        )}
      </div>
      {/* Intro slide */}
      <div style={{ opacity: introOp, position: 'absolute', inset: 0 }}>
        <SectionIntro title={title} subtitle={subtitle} />
      </div>
    </AbsoluteFill>
  );
};

// ── Preset section: intro → zoom in → split result ────────────────────────────
const SectionPreset: React.FC = () => {
  const f = useCurrentFrame();
  const introOp = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
  // First part: zoom in on sidebar click
  const zoomOp  = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR, TITLE_DUR + s(2), TITLE_DUR + s(2.5)],
    [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  // Second part: split showing result
  const splitOp = interpolate(f, [TITLE_DUR + s(2), TITLE_DUR + s(2.5)], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const labelOp = interpolate(f, [TITLE_DUR + s(2.5) + 8, TITLE_DUR + s(2.5) + 26], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill>
      {/* Zoom phase */}
      <div style={{ opacity: zoomOp, position: 'absolute', inset: 0 }}>
        <FullClip startFrom={CLIPS.presetClick} frame={f}
          zoom={{ from: TITLE_DUR + s(0.3), to: TITLE_DUR + s(1.5), originX: '82%', originY: '38%' }} />
      </div>
      {/* Split phase */}
      <div style={{ opacity: splitOp, position: 'absolute', inset: 0, display: 'flex' }}>
        <div style={{ width: '55%', height: '100%', overflow: 'hidden' }}>
          <OffthreadVideo src={VIDEO_SRC} startFrom={CLIPS.presetResult}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'left top' }} />
        </div>
        <div style={{ width: 1, background: '#3f3f46', flexShrink: 0 }} />
        <div style={{ flex: 1, height: '100%', overflow: 'hidden' }}>
          <OffthreadVideo src={VIDEO_SRC} startFrom={CLIPS.presetResult}
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'right top' }} />
        </div>
        <div style={{ position: 'absolute', bottom: 32, left: 36, opacity: labelOp }}>
          <span style={{
            fontFamily: 'GothamMedium, system-ui, sans-serif',
            fontSize: 11, color: '#a1a1aa', letterSpacing: '0.14em', textTransform: 'uppercase',
            background: 'rgba(9,9,11,0.85)', padding: '4px 12px', borderRadius: 6, border: '1px solid #3f3f46',
          }}>Before</span>
        </div>
        <div style={{ position: 'absolute', bottom: 32, right: 36, opacity: labelOp }}>
          <span style={{
            fontFamily: 'GothamMedium, system-ui, sans-serif',
            fontSize: 11, color: '#a1a1aa', letterSpacing: '0.14em', textTransform: 'uppercase',
            background: 'rgba(9,9,11,0.85)', padding: '4px 12px', borderRadius: 6, border: '1px solid #3f3f46',
          }}>After</span>
        </div>
      </div>
      {/* Intro slide */}
      <div style={{ opacity: introOp, position: 'absolute', inset: 0 }}>
        <SectionIntro title="Switch Presets" subtitle="One click — instant style change" />
      </div>
    </AbsoluteFill>
  );
};

// ── Render section: intro → render start → crossfade to save dialog ───────────
const SectionRender: React.FC = () => {
  const f = useCurrentFrame();
  const introOp   = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
  const clipOp    = interpolate(f, [TITLE_DUR - FADE, TITLE_DUR], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
  const crossfade = interpolate(f, [TITLE_DUR + s(2.5), TITLE_DUR + s(3.5)], [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });

  return (
    <AbsoluteFill>
      <div style={{ opacity: clipOp, position: 'absolute', inset: 0, overflow: 'hidden' }}>
        <OffthreadVideo src={VIDEO_SRC} startFrom={CLIPS.renderStart}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'left top', opacity: 1 - crossfade }} />
        <OffthreadVideo src={VIDEO_SRC} startFrom={CLIPS.renderDone}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'left top', opacity: crossfade }} />
      </div>
      <div style={{ opacity: introOp, position: 'absolute', inset: 0 }}>
        <SectionIntro title="Render & Save" subtitle="Choose exactly where to save your file" />
      </div>
    </AbsoluteFill>
  );
};

// ── Word-by-word text reveal ───────────────────────────────────────────────────
const WordReveal: React.FC<{
  words: string[]; frame: number; startFrame: number;
  style?: React.CSSProperties; wordStyle?: React.CSSProperties; stagger?: number;
}> = ({ words, frame, startFrame, style, wordStyle, stagger = 7 }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 0.28em', ...style }}>
    {words.map((w, i) => {
      const sf = startFrame + i * stagger;
      const op = interpolate(frame, [sf, sf + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const y  = interpolate(frame, [sf, sf + 14], [12, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: eOut });
      return (
        <span key={i} style={{ opacity: op, transform: `translateY(${y}px)`, display: 'inline-block', ...wordStyle }}>
          {w}
        </span>
      );
    })}
  </div>
);

// ── Intro ──────────────────────────────────────────────────────────────────────
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <WordReveal words={['Caption', 'Studio']} frame={f} startFrame={8} stagger={10}
        style={{ marginBottom: 20 }}
        wordStyle={{ fontFamily: "'ZTTalkBoldItalic', sans-serif", fontSize: 110, color: '#fafafa', letterSpacing: '0.02em' }} />
      <div style={{ width: 40, height: 3, background: '#f97316', borderRadius: 2, marginBottom: 20,
        opacity: interpolate(f, [26, 36], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }} />
      <WordReveal words={['AI-powered.', 'Yours', 'to', 'keep.']} frame={f} startFrame={30} stagger={7}
        wordStyle={{ fontFamily: 'GothamMedium, system-ui, sans-serif', fontSize: 26, color: '#71717a', letterSpacing: '0.06em', fontWeight: 400 }} />
    </AbsoluteFill>
  );
};

// ── Outro ──────────────────────────────────────────────────────────────────────
const Outro: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 120px' }}>
      <WordReveal words={['The', 'barrier', 'is', 'lower']} frame={f} startFrame={6} stagger={7}
        style={{ marginBottom: 10 }}
        wordStyle={{ fontFamily: 'GothamBold, system-ui, sans-serif', fontSize: 46, color: '#fafafa', letterSpacing: '-0.01em' }} />
      <WordReveal words={['than', 'you', 'think.']} frame={f} startFrame={34} stagger={7}
        wordStyle={{ fontFamily: 'GothamBold, system-ui, sans-serif', fontSize: 46, color: '#f97316', letterSpacing: '-0.01em' }} />
    </AbsoluteFill>
  );
};

// ── Root ───────────────────────────────────────────────────────────────────────
export const PreviewVideo: React.FC = () => {
  const f = useCurrentFrame();

  const sections: Array<{ at: number; dur: number }> = [
    { at: T_INTRO,      dur: INTRO_DUR      },
    { at: T_UPLOAD,     dur: UPLOAD_DUR     },
    { at: T_PREVIEW,    dur: PREVIEW_DUR    },
    { at: T_PRESET,     dur: PRESET_DUR     },
    { at: T_STYLE,      dur: STYLE_DUR      },
    { at: T_TRANSCRIPT, dur: TRANSCRIPT_DUR },
    { at: T_RENDER,     dur: RENDER_DUR     },
    { at: T_OUTRO,      dur: OUTRO_DUR      },
  ];

  const ops = sections.map(({ at, dur }) => sectionOp(f, at, dur));
  const musicOp = interpolate(f, [0, 20, PREVIEW_FRAMES - 30, PREVIEW_FRAMES], [0, 0.35, 0.35, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: '#09090b' }}>
      <style>{FONTS}</style>

      {/* Background music */}
      <Audio src={staticFile('preview-music.mp3')} volume={musicOp} />

      {/* 0 — Intro */}
      <div style={{ opacity: ops[0], position: 'absolute', inset: 0 }}>
        <Sequence from={T_INTRO} durationInFrames={INTRO_DUR}><Intro /></Sequence>
      </div>

      {/* 1 — Upload */}
      <div style={{ opacity: ops[1], position: 'absolute', inset: 0 }}>
        <Sequence from={T_UPLOAD} durationInFrames={UPLOAD_DUR}>
          <SectionClip title="Upload" subtitle="Drop any video — MP4, MOV, and more"
            startFrom={CLIPS.upload} />
        </Sequence>
      </div>

      {/* 2 — Live preview */}
      <div style={{ opacity: ops[2], position: 'absolute', inset: 0 }}>
        <Sequence from={T_PREVIEW} durationInFrames={PREVIEW_DUR}>
          <SectionClip title="Live Preview" subtitle="See captions update in real time"
            startFrom={CLIPS.preview} />
        </Sequence>
      </div>

      {/* 3 — Preset change */}
      <div style={{ opacity: ops[3], position: 'absolute', inset: 0 }}>
        <Sequence from={T_PRESET} durationInFrames={PRESET_DUR}>
          <SectionPreset />
        </Sequence>
      </div>

      {/* 4 — Style adjust */}
      <div style={{ opacity: ops[4], position: 'absolute', inset: 0 }}>
        <Sequence from={T_STYLE} durationInFrames={STYLE_DUR}>
          <SectionSplit
            title="Fine-tune Everything"
            subtitle="Font, glow, stroke, shadow — all live"
            leftStart={CLIPS.styleRight}
            rightStart={CLIPS.styleLeft}
            leftLabel="Live Result"
            rightLabel="Controls"
          />
        </Sequence>
      </div>

      {/* 5 — Transcript edit */}
      <div style={{ opacity: ops[5], position: 'absolute', inset: 0 }}>
        <Sequence from={T_TRANSCRIPT} durationInFrames={TRANSCRIPT_DUR}>
          <SectionClip title="Edit Transcript" subtitle="Click any block to fix words or timing"
            startFrom={CLIPS.transcript} />
        </Sequence>
      </div>

      {/* 6 — Render → Save */}
      <div style={{ opacity: ops[6], position: 'absolute', inset: 0 }}>
        <Sequence from={T_RENDER} durationInFrames={RENDER_DUR}>
          <SectionRender />
        </Sequence>
      </div>

      {/* 7 — Outro */}
      <div style={{ opacity: ops[7], position: 'absolute', inset: 0 }}>
        <Sequence from={T_OUTRO} durationInFrames={OUTRO_DUR}><Outro /></Sequence>
      </div>
    </AbsoluteFill>
  );
};
