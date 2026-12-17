import {Film, camera, ease, fog, haze, pic, seed} from '../Film';

export const Dawn=()=> <Film paint={(g,f)=>{
  const wide=ease(f,1690,154);
  camera(g,1.94-.94*wide,450-32*wide,290-55*wide);
  pic(g,'field');
  // Основание шин на разных глубинах. Передний край травы закрывает низ колёс.
  haze(g,380,336,120,14,'#10151ce8');
  haze(g,578,312,110,12,'#10151ce8');
  pic(g,'police',471,226,210,118);
  pic(g,'car',243,201,268,151);
  for(const [x,y,width] of [[284,329,182],[474,305,201]]){
    g.save();g.beginPath();g.moveTo(x,y+30);
    for(let i=0;i<width;i++){
      const depth=x===284 && i<41 ? -16 : i>width*.57 ? -6 : 0;
      g.lineTo(x+i,y+depth+seed(i)*9);
    }
    g.lineTo(x+width,y+30);g.closePath();g.clip();pic(g,'field');g.restore();
  }
  for(const i of [0,1]){
    g.save();g.globalAlpha=ease(f,1633,10)*Math.max(0,Math.sin(f*.32+i*Math.PI))**5;
    haze(g,576+27*i,247,36,23,i?'#ff3036':'#328aff');
    haze(g,576+27*i,247,9,5,'#fffafa');g.restore();
  }
  fog(g,f,.16);
  g.fillStyle='#bad6ec22';g.fillRect(0,0,836,470);
}}/>;
