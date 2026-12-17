import {track} from '../../../Engine/Components/Motion';
import {Manor} from './Manor';

export function TestReflection({f}:{f:number}) {
  const camera=f<90?{target:{x:981,y:track(f,[0,89],[540,532])},zoom:track(f,[0,89],[1.028,1.058])}:
    f<165?{target:{x:1061,y:267},zoom:2.95}:
    {target:{x:1061,y:414},zoom:1.88};
  return <Manor f={f} camera={camera}/>;
}
