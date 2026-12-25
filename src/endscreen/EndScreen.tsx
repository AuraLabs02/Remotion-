import React from 'react';
import {type CalculateMetadataFunction, useCurrentFrame, useVideoConfig} from 'remotion';
import {Film} from './Film';
import {SECONDS, speedAt} from './scene';

export const END_FPS = 60;
export const END_DURATION = SECONDS * END_FPS;

/** Plain playback, for Remotion Studio. The final render goes through scripts/render-endscreen.mjs. */
export const EndScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Film t={frame / fps} />;
};

export type SampleProps = {
  /** Exact moments to draw, one per rendered frame. */
  plan: number[] | null;
  fps: number;
  seconds?: number;
  speed?: number[];
};

/** Draws an arbitrary list of moments; the render script blends them into motion-blurred frames. */
export const EndScreenSamples: React.FC<SampleProps> = ({plan}) => {
  const frame = useCurrentFrame();
  return <Film t={plan ? plan[frame] : 0} />;
};

export const sampleMetadata: CalculateMetadataFunction<SampleProps> = ({props}) => ({
  durationInFrames: props.plan ? props.plan.length : 1,
  props: props.plan ? props : {...props, seconds: SECONDS, speed: Array.from({length: SECONDS * 240 + 1}, (_, i) => Math.round(speedAt(i / 240)))},
});
