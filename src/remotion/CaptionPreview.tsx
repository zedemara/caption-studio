import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Captions } from './Captions';
import type { CaptionVideoProps } from '../types';

// Dark background + subtle gradient — no video, used only for the style preview
export const CaptionPreview: React.FC<CaptionVideoProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: '#0a0a0e' }}>
    <AbsoluteFill style={{
      background: 'radial-gradient(ellipse at 50% 70%, rgba(40,10,80,0.35) 0%, transparent 65%)',
      pointerEvents: 'none',
    }} />
    <Captions {...props} />
  </AbsoluteFill>
);
