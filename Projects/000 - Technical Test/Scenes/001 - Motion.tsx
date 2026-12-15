import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

export const Motion = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const t = frame / Math.max(1, durationInFrames - 1);
  const opacity = interpolate(t, [0, 0.14, 0.86, 1], [0.3, 1, 1, 0.3]);
  const scale = 1 + 0.22 * Math.sin(Math.PI * t);

  return (
    <AbsoluteFill style={{backgroundColor: '#0c1828'}}>
      <svg width="100%" height="100%" viewBox="0 0 1200 675" fontFamily="Arial, sans-serif">
        <g transform={`translate(600 236) scale(${scale})`}>
          <circle r="90" fill="none" stroke="#36536b" strokeWidth="2" />
          <circle r="58" fill="#60e6cd" opacity={opacity} />
          <circle cx="90" r="12" fill="#ffb565" transform={`rotate(${360 * t - 90})`} />
        </g>
        <text x="600" y="446" textAnchor="middle" fontSize="56" fontWeight="700" fill="#f4f8ff" opacity={opacity}>
          Technical Test
        </text>
        <path d="M300 526H900" stroke="#36536b" strokeWidth="4" />
        <path d={`M300 526h${600 * t}`} stroke="#60e6cd" strokeWidth="4" />
        <circle cx={300 + 600 * t} cy="526" r="8" fill="#60e6cd" />
      </svg>
    </AbsoluteFill>
  );
};
