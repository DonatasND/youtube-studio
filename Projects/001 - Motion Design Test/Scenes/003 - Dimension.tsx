import {useCurrentFrame} from 'remotion';
import {ease, Lacquer, tunnel} from './Lacquer';

export const Dimension = () => {
  const t = useCurrentFrame() / 150;
  const roll = 0.7 + 1.4 * t + 2.3 * ease(t);
  return <Lacquer shape={u => tunnel(u, 42 * ease(t), roll)} />;
};
