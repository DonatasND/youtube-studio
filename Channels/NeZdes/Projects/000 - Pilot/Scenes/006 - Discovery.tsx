import {Film, pic, ease, camera, haze, dust, actor, card, hand} from './Film';

export const Discovery = () => <Film paint={(g,f)=>{
  const gaze=ease(f,12,27),edge=ease(f,52,23),push=ease(f,91,36),lift=ease(f,169,13);
  if(f<52){
    pic(g,'hall');
    g.filter='brightness(.85)';actor(g,'read',380+18*gaze,46-33*gaze,859,-.14*gaze);
    g.filter='none';haze(g,846,197,440,440,'#f3a1334a');
  }else{
    camera(g,1+.38*push,418+push*65,235);
    pic(g,'wall');
    card(g,508-14*lift,229-9*lift,328+edge*67+lift*48,-.043+.08*lift);
    if(lift<.1)haze(g,509,109,6,6,'#ffeaba');
    g.filter='brightness(.49) blur(4px)';actor(g,'back',33-edge*78,29,830,.06);g.filter='none';
    hand(g,350+23*lift,332+(1-ease(f,149,20))*237-lift*19,.37);
  }
  dust(g,f);
}}/>;
