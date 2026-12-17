import {track} from '../../../Engine/Components/Motion';
import {Manor} from './Manor';

export function Trapped({f}:{f:number}) {
  const camera=f<660?{target:{x:981,y:540},zoom:1.028}:
    {target:{x:1204,y:322},zoom:track(f,[660,715],[2.96,3.25])};
  return <Manor f={f} camera={camera}/>;
}
