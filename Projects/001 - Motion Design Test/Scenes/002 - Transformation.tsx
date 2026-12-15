import {useCurrentFrame} from 'remotion';
import {blend, corona, ease, Lacquer, tunnel, wave} from './Lacquer';

export const Transformation = () => {
  const t = useCurrentFrame() / 150;
  return <Lacquer shape={u => {
    const curl = ease((t - 0.13 * (1 - u)) / 0.43);
    const plunge = ease((t - 0.57 - 0.10 * (1 - u)) / 0.33);
    const hoop = corona(u, -2.4 + 3.2 * ease(t), 0.48 * Math.sin(Math.PI * t));
    const folded = blend(wave(u, 1.24 + 0.14 * t), hoop, curl);
    return blend(folded, tunnel(u, 0, 0.7 + 1.4 * (t - 1)), plunge);
  }} />;
};
