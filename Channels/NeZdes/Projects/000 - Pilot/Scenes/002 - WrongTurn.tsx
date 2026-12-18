import {Film, pic, ease, camera, haze, seed} from './Film';

export const WrongTurn = () => <Film paint={(g,f)=>{
  const turn=ease(f,151,32);
  if(f<51){
    const t=f/51;
    camera(g,1+t*.17,418,235+t*5);
    pic(g,'road');
    haze(g,430,310,197,38,'#ffefc486');
    for(let i=0;i<5;i++){
      const u=((i/5+t*.84)%1)**2;
      g.fillStyle='#eee2b596';g.fillRect(418-u*4,283+u*195,1+u*8,2+u*22);
    }
    g.save();g.translate(0,Math.sin(f*.45)*.7);
    haze(g,428,430,205,32,'#000000ef');pic(g,'car',180,172,476,268);
    for(const x of [371,551])haze(g,x,319,35,23,'#ff31188a');
    g.restore();
    for(let i=0;i<4;i++){
      const u=((f+i*16)%33)/33;
      g.fillStyle='#07101cce';g.fillRect(i%2?744+u*105:65-u*103,0,9+u*25,470);
    }
  }else{
    const close=ease(f,51,29)-ease(f,112,37);
    camera(g,1.12+.78*close,439+188*close+turn*19,246+85*close);
    g.translate(418,235+Math.sin(f*.34)*.8);g.rotate(-.044*turn);g.translate(-418,-235);
    pic(g,'dash');
    g.save();g.beginPath();g.moveTo(108,20);g.lineTo(500,20);g.lineTo(500,103);g.lineTo(690,103);g.lineTo(650,274);g.lineTo(135,269);g.closePath();g.clip();
    haze(g,382+150*turn,251,146,56,'#ffe4a378');
    for(let i=0;i<32;i++){
      const d=((i*.137+f*.019)%1)**2;
      g.fillStyle='#fff4c444';g.fillRect(432+(seed(i)-.5)*375*d-turn*55,198+d*81,1+d*3,1+d*2);
    }
    g.restore();
    g.save();g.translate(665,292);g.rotate(.028);g.beginPath();g.rect(0,0,131,84);g.clip();
    g.fillStyle='#13242b';g.fillRect(0,0,131,84);
    g.translate(0,(f-51)*.18);
    g.lineJoin='round';g.lineCap='round';g.strokeStyle='#55737a';g.lineWidth=2;
    g.stroke(new Path2D('M-3 5L37 39L39 90M-4 60L59 42L50 -36M95 -40L107 27L148 31M16 -30L93 65L138 64'));
    g.lineWidth=5;g.strokeStyle=f>=71?'#ff9637':'#6fdbec';
    g.stroke(new Path2D('M60 91L57 32L101 12L103 -34'));
    g.restore();g.fillStyle='white';g.fill(new Path2D('M724 332L716 353L724 349L733 353Z'));
    if(f>=71&&f<83)haze(g,726,330,62,54,'#ff8b414d');
    if(turn>0){
      g.save();g.translate(286,464);g.beginPath();g.arc(0,0,190,0,Math.PI*2);g.clip();g.rotate(turn*.29);
      pic(g,'dash',-286,-464);g.restore();
    }
  }
  g.setTransform(1920/836,0,0,1080/470,0,0);
  g.fillStyle='rgba(155,177,183,'+Math.max(.63*(1-ease(f,0,8)),.92*ease(f,184,29))+')';g.fillRect(0,0,836,470);
}}/>;
