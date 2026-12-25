import React from 'react';
import {ICON_PATHS, type IconName} from './paths';

export type {IconName};

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  /** Exact position. Without it the icon is an ordinary box that can be styled. */
  x?: number;
  y?: number;
  opacity?: number;
  style?: React.CSSProperties;
};

export const Icon: React.FC<IconProps> = ({name, size = 24, color = '#f1f1f1', x, y, opacity, style}) => {
  const paths = ICON_PATHS[name].map((d) => <path key={d.slice(0, 24)} d={d} />);
  if (x !== undefined && y !== undefined) {
    return (
      <svg width={1} height={1} fill={color} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity, ...style}}>
        <g transform={`translate(${x} ${y}) scale(${size / 24})`}>{paths}</g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={color} style={{display: 'block', flexShrink: 0, overflow: 'visible', opacity, ...style}}>
      {paths}
    </svg>
  );
};
