import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig, staticFile, spring } from 'remotion';
import type { CaptionVideoProps, Word } from '../types';

const WORDS_PER_LINE = 2;
const MAX_PER_BLOCK = 4;
const PAUSE_THRESHOLD = 0.7;

interface Block { words: Word[]; startTime: number; endTime: number }

const lineChars = (line: Word[]) =>
  line.length === 0 ? 0 : line.reduce((s, w) => s + w.word.length, 0) + line.length - 1;

function buildBlocks(words: Word[]): Block[] {
  const result: Block[] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const prev = cur[cur.length - 1];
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

function fontFormat(file: string) {
  const ext = file.split('.').pop()?.toLowerCase() ?? 'otf';
  if (ext === 'ttf') return 'truetype';
  if (ext === 'woff2') return 'woff2';
  if (ext === 'woff') return 'woff';
  return 'opentype';
}

export const Captions: React.FC<CaptionVideoProps> = (props) => {
  const {
    words, fontSize: base, activeColor, inactiveColor, fontFamily,
    strokeWidth, strokeColor, strokeOuter,
    glowColor, glowStrength, glowOpacity, glowType = 'outer',
    shadowOpacity, shadowOffsetX, shadowOffsetY, shadowBlur,
    bottomPercent,
    wordScale = 1,
    letterSpacingExpand = 0,
    wordReveal = false,
    animationType = 'pop',
    highlightColor = '#feff06',
    customFonts,
  } = props;

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const blocks = useMemo(() => buildBlocks(words), [words]);

  let active: Block | null = null;
  let activeIdx = -1;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const nextStart = i < blocks.length - 1 ? blocks[i + 1].startTime : Infinity;
    if (t >= b.startTime && t < Math.min(b.endTime + 0.4, nextStart)) {
      active = b;
      activeIdx = i;
      break;
    }
  }
  if (!active) return null;

  const nextBlockStart = activeIdx < blocks.length - 1
    ? blocks[activeIdx + 1].startTime
    : active.endTime + 0.4;
  const blockDuration = Math.max(nextBlockStart - active.startTime, 0.001);
  const blockProgress = (t - active.startTime) / blockDuration;

  const allLine1 = active.words.slice(0, WORDS_PER_LINE);
  const allLine2 = active.words.slice(WORDS_PER_LINE);
  const maxChars = Math.max(lineChars(allLine1), allLine2.length ? lineChars(allLine2) : 0);
  const baseFontSize = Math.max(40, Math.min(base, Math.floor(960 / (maxChars * 0.55))));

  const containerScale = 1 + (wordScale - 1) * blockProgress;
  const currentLetterSpacing = `${letterSpacingExpand * blockProgress}em`;
  const paintOrder = strokeOuter ? 'stroke fill' : 'fill stroke';
  const showOuter = glowType === 'outer' || glowType === 'both';
  const showInner = glowType === 'inner' || glowType === 'both';

  const baseWordOpacity = (w: Word): number => {
    if (!wordReveal) return 1;
    if (t < w.start) return 0;
    if (t >= w.end) return 1;
    return (t - w.start) / Math.max(w.end - w.start, 0.001);
  };

  const renderWord = (w: Word, i: number) => {
    const on = t >= w.start && t <= w.end;
    const wsf = Math.floor(w.start * fps);
    const elapsed = Math.max(0, frame - wsf);
    const opacity = baseWordOpacity(w);
    const color = on ? activeColor : inactiveColor;

    // Standard span with SVG filter applied
    const filteredSpan = (extraStyle: React.CSSProperties, children: React.ReactNode = w.word) => (
      <span key={i} style={{
        color,
        filter: 'url(#wf)',
        WebkitTextStroke: `${strokeWidth}px ${strokeColor}`,
        paintOrder,
        display: 'inline-block',
        lineHeight: 1.2,
        verticalAlign: 'middle',
        opacity,
        ...extraStyle,
      }}>
        {children}
      </span>
    );

    switch (animationType) {

      case 'pop': {
        const s = spring({ frame: elapsed, fps, config: { damping: 10, mass: 0.4, stiffness: 300 } });
        return filteredSpan({ transform: `scale(${s})`, transformOrigin: 'center bottom' });
      }

      case 'bounce': {
        const s = spring({ frame: elapsed, fps, config: { damping: 6, mass: 0.8, stiffness: 160 } });
        const fo = Math.min(elapsed / Math.max(fps * 0.12, 1), 1);
        return filteredSpan({
          transform: `translateY(${(1 - s) * 44}px)`,
          opacity: opacity * fo,
        });
      }

      case 'slide': {
        const s = spring({ frame: elapsed, fps, config: { damping: 22, mass: 0.8, stiffness: 220 } });
        const fo = Math.min(elapsed / Math.max(fps * 0.1, 1), 1);
        return filteredSpan({
          transform: `translateY(${(1 - s) * 28}px)`,
          opacity: opacity * fo,
        });
      }

      case 'typewriter': {
        const wordDurFrames = Math.max((w.end - w.start) * fps, 1);
        const progress = frame < wsf ? 0 : Math.min(elapsed / wordDurFrames, 1);
        const charsToShow = frame < wsf ? 0 : Math.max(1, Math.ceil(w.word.length * progress));
        return filteredSpan({}, (
          <>
            {w.word.slice(0, charsToShow)}
            <span style={{ opacity: 0 }}>{w.word.slice(charsToShow)}</span>
          </>
        ));
      }

      case 'highlight': {
        if (on) {
          return (
            <span key={i} style={{
              background: highlightColor,
              color: '#000',
              WebkitTextStroke: '0px transparent',
              borderRadius: '0.12em',
              padding: '0.02em 0.12em',
              display: 'inline-block',
              lineHeight: 1.2,
              verticalAlign: 'middle',
              opacity,
            }}>
              {w.word}
            </span>
          );
        }
        return filteredSpan({});
      }

      default:
        return filteredSpan({});
    }
  };

  const row: React.CSSProperties = {
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    lineHeight: 1.2,
    gap: '0.2em',
    letterSpacing: currentLetterSpacing,
  };

  const customFontCss = (customFonts ?? [])
    .map(f => `@font-face { font-family:'${f.family}'; src:url('${staticFile('fonts/' + f.file)}') format('${fontFormat(f.file)}'); }`)
    .join('\n');

  return (
    <>
      <style>{`
        @font-face { font-family:'InterBlack';       src:url('${staticFile('fonts/Inter-Black-900.otf')}')    format('opentype'); font-weight:900; }
        @font-face { font-family:'Montra';           src:url('${staticFile('fonts/Montra-Regular.otf')}')     format('opentype'); }
        @font-face { font-family:'ZTTalkBoldItalic'; src:url('${staticFile('fonts/ZTTalk-BoldItalic.otf')}')  format('opentype'); font-weight:700; font-style:italic; }
        @font-face { font-family:'GothamBold';       src:url('${staticFile('fonts/GothamBold.otf')}')         format('opentype'); font-weight:700; }
        @font-face { font-family:'GothamMedium';     src:url('${staticFile('fonts/GothamMedium.ttf')}')       format('truetype'); font-weight:500; }
        ${customFontCss}
      `}</style>

      <svg style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
        <defs>
          <filter id="wf" colorInterpolationFilters="sRGB" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceAlpha" stdDeviation={shadowBlur} result="sb"/>
            <feOffset in="sb" dx={shadowOffsetX} dy={shadowOffsetY} result="so"/>
            <feFlood floodColor="black" floodOpacity={shadowOpacity} result="sc"/>
            <feComposite in="sc" in2="so" operator="in" result="shadow"/>
            {showOuter && <>
              <feGaussianBlur in="SourceAlpha" stdDeviation={glowStrength} result="og_blur"/>
              <feFlood floodColor={glowColor} floodOpacity={glowOpacity} result="og_color"/>
              <feComposite in="og_color" in2="og_blur" operator="in" result="outerGlow"/>
            </>}
            {showInner && <>
              <feGaussianBlur in="SourceAlpha" stdDeviation={glowStrength * 0.5} result="ig_blur"/>
              <feFlood floodColor={glowColor} floodOpacity={glowOpacity} result="ig_color"/>
              <feComposite in="ig_color" in2="SourceAlpha" operator="in" result="ig_clipped"/>
              <feComposite in="ig_clipped" in2="ig_blur" operator="over" result="innerGlow"/>
            </>}
            <feMerge>
              <feMergeNode in="shadow"/>
              {showOuter && <feMergeNode in="outerGlow"/>}
              {showInner && <feMergeNode in="innerGlow"/>}
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
      </svg>

      <div style={{
        position: 'absolute', bottom: `${bottomPercent}%`,
        left: '50%', transform: 'translateX(-50%)', width: '92%', textAlign: 'center',
      }}>
        <div style={{
          fontFamily: `'${fontFamily}',"Arial Black",sans-serif`,
          fontWeight: 900,
          fontSize: baseFontSize,
          transform: `scale(${containerScale})`,
          transformOrigin: 'center bottom',
          display: 'inline-block',
          width: '100%',
        }}>
          {allLine1.length > 0 && <div style={row}>{allLine1.map(renderWord)}</div>}
          {allLine2.length > 0 && <div style={row}>{allLine2.map(renderWord)}</div>}
        </div>
      </div>
    </>
  );
};
