import React from 'react';
import { AbsoluteFill, OffthreadVideo } from 'remotion';
import { Captions } from './Captions';
import type { CaptionVideoProps } from '../types';

export const CaptionVideo: React.FC<CaptionVideoProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    <OffthreadVideo src={props.videoSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    <AbsoluteFill>
      <Captions {...props} />
    </AbsoluteFill>
  </AbsoluteFill>
);
