import {clamp, type Context} from '../../../../../Engine/Components/Character';

export type Pinch = {open:number; grip:number; betweenFingers:(g:Context)=>void};

// Правая кисть со стороны тыла. Ось X направлена от запястья к кончикам пальцев.
export function drawGrip(g:Context, {open,grip,betweenFingers}:Pinch, wrist:number) {
  const close=clamp(grip), spread=clamp(open)*(1-close);
  const rest=1-clamp(open);
  g.save();
  g.translate(511,501);
  g.rotate((90+wrist)*Math.PI/180);
  g.lineJoin='round';
  g.lineCap='round';
  const skin=g.createLinearGradient(-14,0,22,0);
  skin.addColorStop(0,'#f8a05200');
  skin.addColorStop(.15,'#f8a052');
  skin.addColorStop(1,'#ffa959');
  const shade=g.createLinearGradient(0,-29,6,25);
  shade.addColorStop(0,'#ffb96a');
  shade.addColorStop(.58,'#faa251');
  shade.addColorStop(1,'#e37e38');
  function ink(d:string,fill:string|CanvasGradient,stroke='#301506',width=1.65) {
    const p=new Path2D(d);
    g.fillStyle=fill;g.fill(p);
    if(width){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }

  // Дальний большой палец противостоит указательному.
  const h=-34-12*spread+7*rest;
  ink(`M0 -15 Q14 -20 27 ${h+4} Q35 ${h-3} 45 ${h-3}
    L${61-9*rest} ${h+1} Q${68-9*rest} ${h+6} ${59-9*rest} ${h+12}
    L41 ${h+11} Q24 -3 13 1Z`,'#e98940');
  g.save();
  g.resetTransform();
  betweenFingers(g);
  g.restore();

  // Единый силуэт кисти с раздельными фалангами. При закрытии пальцы сгибаются.
  const x=70+9*rest+4*spread-7*close;
  const y=-18-8*spread+5*rest;
  const m=x+3-3*close, r=x-6-6*close, l=x-18-6*close;
  // Шов на предплечье остаётся в его системе координат при любом наклоне кисти.
  const a=wrist*Math.PI/180;
  const join=(y:number)=>`${-15*Math.cos(a)+y*Math.sin(a)} ${15*Math.sin(a)+y*Math.cos(a)}`;
  const contour=`M${join(-15.6)} Q-2 -16 8 -18 L29 -23 Q38 -26 46 ${y-5}
    L${x-9} ${y-5} Q${x+4} ${y-5} ${x+2} ${y+2}
    Q${x+1} ${y+7} ${x-6} ${y+7} L48 ${y+7}
    L${m-6} -10 Q${m+4} -9 ${m+1} -2 Q${m} 2 ${m-8} 2 L47 2
    L${r-3} 3 Q${r+5} 5 ${r-1} 12 Q${r-4} 15 ${r-11} 14 L41 14
    L${l-3} 15 Q${l+4} 18 ${l-2} 23 Q${l-4} 26 ${l-14} 25
    L23 24 Q13 23 4 19 Q-3 17 ${join(18.5)}`;
  g.save();
  if(close>0){
    g.beginPath();g.rect(40,-44,60,90);g.clip();
    g.shadowColor='rgba(47,20,7,'+(.45*close)+')';g.shadowBlur=3;g.shadowOffsetY=3;
    ink(contour,skin);
  }
  g.restore();
  g.save();
  g.clip(new Path2D(contour));
  g.fillStyle=skin;
  g.fillRect(-24,-40,130,80);
  g.globalAlpha=.6;
  g.beginPath();g.ellipse(48,0,47,45,0,0,Math.PI*2);g.clip();
  g.fillStyle=shade;g.fillRect(0,-40,110,80);
  g.restore();
  g.lineWidth=1.65;
  g.strokeStyle='#301506';g.stroke(new Path2D(contour));
  g.save();g.clip(new Path2D(contour));
  ink('M-9 13 Q13 21 29 18 L46 21 Q33 27 13 20Z','#c46b3090','',0);
  g.restore();
  for(const [tx,ty,len] of [[x,y,13],[m,-4,12],[r,8,11],[l,20,8]]) {
    ink(`M${tx-2} ${ty-2.7} q-5 -2 -9 0 v5 q5 1 9 -1Z`,'#ffc386','#b86530',.65);
    ink(`M${tx-len-7} ${ty-4} q2 3 0 7`,'#0000','#ab5528',.8);
  }
  for(const [px,py] of [[48,y+7],[47,2],[41,14]]){
    ink(`M${px} ${py} q-7 -1 -15 -3 q6 3 15 3`,'#783513','#713413',.65);
  }
  ink('M4 3 Q16 -5 33 -7 Q22 -8 4 3','#de7e38','',0);
  g.restore();
}
