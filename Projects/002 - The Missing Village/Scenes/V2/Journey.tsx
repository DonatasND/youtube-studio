import {Sequence} from 'remotion';
import {WrongTurn} from '../002 - WrongTurn';
import {Film, camera, ease, fog, haze, pic} from '../Film';

export function Journey({f}:{f:number}){
  // Только исходный вид из салона до начала деформации руля.
  if(f>=186 && f<286) return <Sequence from={135}><WrongTurn/></Sequence>;
  return <Film paint={g=>{
    if(f<368){
      const turn=f>=286;
      camera(g,turn?1.36:1.04,turn?418+82*ease(f,300,42):418,235);
      pic(g,'road');
      haze(g,turn?554:420,321,240,94,'#ffdea633');
      fog(g,f,turn ? .09+.85*ease(f,315,53):.09);
    }else if(f<609){
      const t=ease(f,432,166);
      camera(g,1.22-.21*t,452-34*t,235);
      pic(g,'street');
      g.fillStyle='#09173552';g.fillRect(0,0,836,470);
      fog(g,f,.16+.83*(1-ease(f,368,96)));
    }else{
      const t=ease(f,612,66);
      camera(g,1+.12*t,418+39*t,235);
      pic(g,'house');
      haze(g,565,236,133,145,'#ffa23755');
      fog(g,f,.09);
    }
  }}/>;
}
