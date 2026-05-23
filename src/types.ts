export interface Word {
  word: string;
  start: number;
  end: number;
}

export type FontFamily = string;
export type GlowType = 'none' | 'outer' | 'inner' | 'both';
export type AnimationType = 'none' | 'pop' | 'bounce' | 'slide' | 'typewriter' | 'highlight';

export interface CustomFont {
  family: string;
  file: string;
}

export interface CaptionParams {
  fontSize: number;
  activeColor: string;
  inactiveColor: string;
  fontFamily: FontFamily;
  strokeWidth: number;
  strokeColor: string;
  strokeOuter: boolean;
  glowColor: string;
  glowStrength: number;
  glowOpacity: number;
  glowType: GlowType;
  wordScale: number;
  letterSpacingExpand: number;
  wordReveal: boolean;
  shadowOpacity: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  shadowBlur: number;
  bottomPercent: number;
  animationType: AnimationType;
  highlightColor: string;
}

export interface CaptionVideoProps extends CaptionParams {
  videoSrc: string;
  words: Word[];
  customFonts?: CustomFont[];
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  videoSrc: string;
  words: Word[];
  fps: number;
  durationInFrames: number;
  params: CaptionParams;
}

export const DEFAULT_PARAMS: CaptionParams = {
  fontSize: 80,
  activeColor: '#ffffff',
  inactiveColor: '#ffffff',
  fontFamily: 'ZTTalkBoldItalic',
  strokeWidth: 6,
  strokeColor: '#000000',
  strokeOuter: true,
  glowColor: '#ffffff',
  glowStrength: 14,
  glowOpacity: 0.8,
  glowType: 'both' as GlowType,
  wordScale: 1.25,
  letterSpacingExpand: 0.35,
  wordReveal: true,
  shadowOpacity: 0.85,
  shadowOffsetX: 3,
  shadowOffsetY: 5,
  shadowBlur: 6,
  bottomPercent: 16,
  animationType: 'pop',
  highlightColor: '#feff06',
};
