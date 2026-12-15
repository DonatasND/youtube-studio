import {useCurrentFrame} from 'remotion';
import {blend, corona, ease, Lacquer, tunnel} from './Lacquer';

export const Resolution = () => {
  const t = useCurrentFrame() / 149;
  const settle = ease((t - 0.39) / 0.61);
  const turn = 4 + 2.1 * ease(t) + 0.18 * Math.sin(Math.PI * settle);
  const petals = 0.25 + 0.75 * settle;
  return <Lacquer zoom={1 + 0.32 * Math.sin(Math.PI * ease(t / 0.85)) - 0.075 * settle}
    shape={u => blend(tunnel(u, 0, 4.4 + 1.4 * t), corona(u, turn, petals),
      ease((t - 0.1 * u) / 0.46))} />;
};
