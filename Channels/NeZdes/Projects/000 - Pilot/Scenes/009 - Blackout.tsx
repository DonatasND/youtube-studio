import {Film, pic, ease, camera, haze, dust, actor} from './Film';

export const Blackout = () => <Film paint={(g,f)=>{
  if(f>=63)return;
  const turn=ease(f,9,26);
  g.save();camera(g,1+.38*turn,418-104*turn,235);pic(g,'hall');g.restore();
  if(f<16)actor(g,'shock',478-turn*156,3,889,-.13-turn*.16,1);
  else if(f<35)actor(g,'turn',521+turn*92,10,887,-.1+.11*turn);
  else actor(g,'back',778,28,881,-.05);
  haze(g,230,230,180,329,'#010207bb');dust(g,f);
}}/>;
