import {Film, pic, ease, camera, haze, fog, seed} from './Film';

export const Field = () => <Film paint={(g,f)=>{
  const blue=ease(f,50,12),move=ease(f,92,30),pull=ease(f,124,38),far=ease(f,166,86);
  const z=3.18-.38*move-.85*pull-.95*far;
  camera(g,z,467-49*move,293-18*pull-40*far);
  pic(g,'field');
  haze(g,502,299,73,9,'#171c27e8');haze(g,394,314,79,12,'#201e20fd');
  haze(g,515,298,54,6,'#0d1017ed');haze(g,402,312,58,8,'#0d1218ed');
  pic(g,'police',455,248,112,63);
  g.filter='saturate(.6) brightness(1.13)';pic(g,'car',314,226,169,95);g.filter='none';
  for(let i=0;i<2;i++){
    const flash=Math.max(0,Math.sin(f*.44+i*Math.PI))**5*blue;
    g.save();g.globalAlpha=flash;const x=511+i*15;
    haze(g,x,259,28,19,i?'#ff263c':'#238aff');haze(g,x,259,6,3,'#ffffff');
    haze(g,442,267,13,39,i?'#ff203850':'#3da1ffe0');g.restore();
  }
  for(let i=0;i<1750;i++){
    const x=seed(i)*836,y=300+seed(2600+i)*186;
    if(y<316&&x<444)continue;
    const h=(.3+(y-300)/92)*(4+seed(i+112)*19);
    const wind=Math.sin(f*.075+x*.027)*h*.27;
    g.strokeStyle=['#b8b59f9c','#4f4a40ad','#dfe7df80'][i%3];g.lineWidth=.32;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x,y-h*.6,x+wind+h*.34,y-h);g.stroke();
  }
  fog(g,f,.17+.12*far);
  g.fillStyle='rgba(195,218,233,'+(.11+.12*far)+')';g.fillRect(0,0,836,470);
}}/>;
