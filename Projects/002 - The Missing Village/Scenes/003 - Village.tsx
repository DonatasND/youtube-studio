import {Film, pic, ease, camera, haze, fog} from './Film';

export const Village = () => <Film paint={(g,f)=>{
  const reveal=ease(f,59,30),roofs=ease(f,92,16),stop=ease(f,125,55);
  g.save();camera(g,1+.28*ease(f,0,180),418+55*ease(f,0,180),235);
  pic(g,'street');g.fillStyle='#1022364d';g.fillRect(0,0,836,470);
  haze(g,485,300,198,70,'rgba(253,227,171,'+(.35*(1-stop))+')');g.restore();
  g.fillStyle='rgba(150,171,175,'+(.74-.41*reveal-.29*roofs)+')';g.fillRect(0,0,836,470);
  fog(g,Math.min(f,220),.55-.34*roofs);
  for(let i=0;i<3;i++)haze(g,400+(i-1)*(167+410*reveal),163,315,199,'rgba(180,199,203,'+(.45*(1-roofs))+')');
  g.save();g.translate(-f*1.6,Math.min(f,138)*1.44);
  pic(g,'car',-56,265,580,326);g.restore();
  g.save();g.translate(875,-17);g.rotate(.043*Math.sin(Math.min(f,220)/33));
  g.fillStyle='#0b151ce6';g.fill(new Path2D('M0 90L-69 82L-126 43L-191 30L-138 45L-182 61L-128 48L-74 88L-115 121L-69 92L0 103Z'));g.restore();
}}/>;
