import React from 'react';
import {Composition} from 'remotion';
import {DURATION, FPS, HEIGHT, WIDTH} from './config/timing';
import {END_DURATION, END_FPS, EndScreen} from './endscreen/EndScreen';
import {Reel} from './Reel';
import './theme/fonts';

export const Root: React.FC = () => (
  <>
    <Composition id="MembershipReel" component={Reel} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="EndScreen" component={EndScreen} durationInFrames={END_DURATION} fps={END_FPS} width={1920} height={1080} />
  </>
);
