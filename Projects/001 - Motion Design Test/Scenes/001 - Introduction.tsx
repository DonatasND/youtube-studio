import {useCurrentFrame} from 'remotion';
import {ease, Lacquer, wave} from './Lacquer';

export const Introduction = () => {
  const t = useCurrentFrame() / 150;
  const pull = ease((t - 0.08) / 0.82);
  const phase = 0.36 + 0.74 * ease(t) + 0.14 * t;
  return <Lacquer zoom={1 + 2.4 * (1 - pull)} turn={-0.49 * (1 - pull)}
    shape={u => wave(u, phase)} />;
};
