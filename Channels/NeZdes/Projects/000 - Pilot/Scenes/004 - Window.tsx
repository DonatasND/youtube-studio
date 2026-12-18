import {Film, pic, ease, camera, haze, fog, actor} from './Film';

export const Window = () => <Film paint={(g,f)=>{
  const step=ease(f,8,41),light=ease(f,52,20);
  g.save();camera(g,1.04+step*.16+light*.19,418+step*24+light*69,235);
  pic(g,'house');haze(g,565,236,110+light*45,130,'rgba(255,154,40,'+(.23+.22*light)+')');g.restore();
  g.filter='brightness(.45) saturate(.72) blur('+light*3+'px)';
  actor(g,'back',124+step*39,86+step*39+Math.sin(f*.17)*3,646-step*75,.016*Math.sin(f*.18));
  g.filter='none';fog(g,f,.12);
}}/>;
