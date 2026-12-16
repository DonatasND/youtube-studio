import {Film, pic, ease, camera, haze, dust, actor} from './Film';

export const Inside = () => <Film paint={(g,f)=>{
  const open=ease(f,7,36),enter=ease(f,70,32),table=ease(f,119,13);
  if(f<143){
    g.save();camera(g,1+enter*.23+table*.4,418+enter*60+table*95,235+table*34);
    pic(g,'table');haze(g,769,242,102,140,'rgba(255,175,61,'+(.23+.045*Math.sin(f*.42))+')');
    g.restore();
    if(f<58){
      g.save();g.globalAlpha=1-ease(f,40,17);camera(g,2.54+open*.4,457,235);
      g.save();g.beginPath();g.rect(278,70,320,350);g.clip();pic(g,'table',278,70,320,350);g.restore();
      g.save();g.beginPath();g.rect(0,0,836,470);g.rect(285,79,296,331);g.clip('evenodd');pic(g,'door');g.restore();
      g.save();g.translate(285,79);g.transform(1-.98*open,open*.19,0,1,0,0);g.beginPath();g.rect(0,0,296,331);g.clip();pic(g,'door',-285,-79);g.restore();
      g.restore();
    }
    if(f>49){
    g.globalAlpha=ease(f,49,12);
      g.filter='brightness(.69)';actor(g,'back',108-148*enter-165*table,95+25*enter,661,.03*enter);g.filter='none';
    }
  }else{
    camera(g,1+ease(f,143,60)*.15,418,235);
    pic(g,'tea');
    for(let i=0;i<4;i++){
      g.beginPath();
      for(let j=0;j<90;j++){
        const y=178-j*2,x=386+i*24+Math.sin(j*.085-f*.066+i)*(.2*j+3)+j*.34;
        g.lineTo(x,y);
      }
      const a=g.createLinearGradient(0,174,0,5);a.addColorStop(0,'#fff3d300');a.addColorStop(.24,'#fff0d434');a.addColorStop(1,'#fff0d400');
      g.lineWidth=5+i;g.strokeStyle=a;g.filter='blur(8px)';g.stroke();g.filter='none';
    }
  }
  dust(g,f);
}}/>;
