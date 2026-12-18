import {Film, camera, card, dust, ease, haze, pic} from '../Film';

export function House({f}:{f:number}){
  return <Film paint={g=>{
    if(f<112 || (f>=978 && f<1185)){
      const t=f<112?ease(f,0,111):ease(f,1062,92);
      const zoom=f<112?1.23+.72*t:1+.93*t;
      camera(g,zoom,418,235+17*t);
      pic(g,'print');
      haze(g,170+450*t,100,310,460,'#ffdfa72c');
    }else if(f<815){
      const enter=ease(f,683,84);
      camera(g,1.17,363+95*enter,235);
      pic(g,'table');
      haze(g,769,242,110,147,'#ffac4945');
    }else if(f<887){
      pic(g,'tea');
      for(let i=0;i<3;i++){
        for(let j=0;j<35;j++){
          const x=384+24*i+Math.sin(j*.24-f*.085+i)*(.55*j+3)+j;
          haze(g,x,172-j*5,9+j*.44,16,'rgba(255,244,221,'+.065*Math.sin(j/11)+')');
        }
      }
    }else if(f<978){
      const t=ease(f,916,62);
      camera(g,1+.42*t,418+54*t,235);
      pic(g,'wall');
      card(g,472,239,502,-.026);
      haze(g,472,99,5,5,'#100703');
      g.fillStyle='#392014';g.beginPath();g.arc(472,98,3,0,7);g.fill();
    }else if(f>=1221 && f<1360){
      pic(g,'wall');
      card(g,418,235,726,.045,1,ease(f,1242,40));
    }else{
      const pan=ease(f,1524,15);
      camera(g,1.34,494-151*pan,235);
      pic(g,'hall');
      haze(g,684,175,148,220,'#ff993734');
    }
    dust(g,f);
  }}/>;
}
