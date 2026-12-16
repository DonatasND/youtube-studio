import {Film, pic, ease, camera, haze, dust, actor, card} from './Film';

export const Stranger = () => <Film paint={(g,f)=>{
  const listen=ease(f,55,15),glance=ease(f,132,9);
  g.save();camera(g,1+.05*ease(f,0,51),418,235);pic(g,'hall');g.restore();
  haze(g,277,244,198,332,'#010304d0');
  const breath=Math.sin(Math.min(f,55)/17)*3;
  if(f<55){
    actor(g,'read',521,21+breath,869,.03);
    card(g,726,541+breath,450,-.25,1);
  }else{
    actor(g,'shock',512-19*listen-glance*15,12-9*listen,889,-.05*listen-.08*glance,glance);
    card(g,726,541+listen*89,450,-.25,1);
  }
  haze(g,813,254,286,395,'#ffb04a35');dust(g,f);
}}/>;
