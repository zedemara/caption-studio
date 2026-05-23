import React from 'react';
import { Composition } from 'remotion';
import { CaptionVideo } from './CaptionVideo';
import { PreviewVideo, PREVIEW_FRAMES } from './PreviewVideo';
import { DEFAULT_PARAMS } from '../types';

export const Root: React.FC = () => (
  <>
    <Composition
      id="CaptionVideo"
      component={CaptionVideo as React.FC<Record<string, unknown>>}
      defaultProps={{ ...DEFAULT_PARAMS, videoSrc: '', words: [] }}
      durationInFrames={1100}
      fps={24}
      width={1080}
      height={1920}
    />
    <Composition
      id="PreviewVideo"
      component={PreviewVideo}
      durationInFrames={PREVIEW_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
  </>
);
