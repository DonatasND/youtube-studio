import {track} from '../../../Engine/Components/Motion';
import {Manor} from './Manor';
import {beat} from './Performance';

export function Knocks({f}:{f:number}) {
  const shake=beat(f);
  const x=f<360?1296:f<435?895:1062;
  const y=f<360?322:f<435?258:362;
  const camera={target:{x:x+6*shake*Math.sin(f*2),y:y+5*shake*Math.cos(f*2)},
    zoom:f<360?track(f,[285,341],[2.94,3.11]):f<435?4.25:2.035};
  return <Manor f={f} camera={camera}/>;
}
