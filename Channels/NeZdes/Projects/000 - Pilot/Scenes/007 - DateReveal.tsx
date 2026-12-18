import {Film, pic, ease, haze, dust, card, hand} from './Film';

export const DateReveal = () => <Film paint={(g,f)=>{
  const find=ease(f,0,48),reveal=ease(f,48,13),flip=ease(f,145,40),focus=ease(f,206,10);
  pic(g,'wall');
  if(f<81){
    card(g,550-132*find,230,1020+520*find+420*reveal,-.027+.024*find);
    haze(g,424+420*reveal,218,162,560,'rgba(255,235,195,'+(.68-.68*reveal)+')');
  }else if(f<145){
    const face=f>=117;
    const w=(face?3130:2030)+ease(f,face?117:81,20)*155;
    card(g,418,face?244:240-w*.258,w,-.009);
  }else{
    const w=693+focus*89;
    card(g,418,234,w,-.03+.086*flip,flip,focus);
    hand(g,418-w*.46*Math.abs(Math.cos(flip*Math.PI)),378+15*Math.sin(flip*Math.PI),.32);
    haze(g,425+478*focus,222,230,490,'rgba(255,238,203,'+(.6*flip*(1-focus))+')');
  }
  dust(g,f);
}}/>;
