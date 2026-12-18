import {Film, pic, ease, haze, dust, card} from './Film';

export const Photograph = () => <Film paint={(g,f)=>{
  const zoom=ease(f,6,108),r=ease(f,97,21);
  pic(g,'wall');
  card(g,418,236,754+zoom*1330,-.055+.064*zoom);
  haze(g,400+f*.23+r*540,225,164,580,'#ffe8bde6');
  haze(g,395+r*470,205,69,470,'#fff2cd8a');
  dust(g,f);
  haze(g,405,238,700,460,'rgba(239,234,217,'+ease(f,145,10)*.83+')');
}}/>;
