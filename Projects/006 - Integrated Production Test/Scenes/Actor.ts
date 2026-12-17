import type {Artwork, Context} from '../../../Engine/Components/Character';
import {attach, place} from '../../../Engine/Components/Motion';
import {armAnchors, mainCharacter, type Quarter} from '../../../Library/Characters/Main Character/Model';

export type Acting = Quarter & {spread:number};
export const guest={x:887,y:1002,scale:.85};
export const image={x:1238,y:983,scale:.806};

// Опорная точка в середине ладони. Зеркальное преобразование только по горизонтали.
export function impact(state:Acting) {
  const palm=attach(armAnchors(image,state).wrist,{x:32,y:0});
  return {x:2*image.x-palm.x,y:palm.y};
}

// Временно исключаем кисть из листа для этого жеста. Оригинал остаётся в кеше модели.
async function prepare() {
  const [sheet,master]=await mainCharacter.load();
  const arm=document.createElement('canvas');
  arm.width=sheet.width;arm.height=sheet.height;
  const g=arm.getContext('2d')!;
  g.drawImage(sheet,0,0);
  g.globalCompositeOperation='destination-out';
  g.fill(new Path2D('M476 497 H530 L570 542 V604 H481Z'));
  return [arm,master];
}

function palm(g:Context, s:number, wrist:number) {
  const rest=1-s;
  const a=wrist*Math.PI/180;
  const join=(y:number)=>`${-12*Math.cos(a)+y*Math.sin(a)} ${12*Math.sin(a)+y*Math.cos(a)}`;
  // Ось X идёт вдоль пальцев. Ладонь раскрывается веером, большой палец отведён.
  const finger=(x:number,y:number,length:number,width:number,angle:number)=>{
    g.save();
    g.translate(x,y*(1-.23*rest));
    g.rotate((angle-12*rest)*Math.PI/180);
    const t=length*(1-.22*rest);
    const h=width/2;
    const d=new Path2D(`M-8 ${-h} Q${t*.35} ${-h*1.12} ${t*.55} ${-h} L${t} ${-h+1.6}
      Q${t+h*.82} 0 ${t} ${h-.95} L${t*.53} ${h*.92} Q${t*.35} ${h*1.21} -8 ${h}`);
    const shade=g.createLinearGradient(0,-h,0,h);
    shade.addColorStop(0,'#ffb76b');shade.addColorStop(.55,'#ffa85d');shade.addColorStop(1,'#e6843b');
    g.fillStyle=shade;g.strokeStyle='#32180c';g.lineWidth=1.6;
    g.fill(d);g.stroke(d);
    g.lineWidth=.8;g.strokeStyle='#b46132';
    for(const k of [.43,.76]){
      g.beginPath();g.moveTo(t*k,-h*.5);g.quadraticCurveTo(t*k+1,0,t*k,h*.43);g.stroke();
    }
    g.restore();
  };
  g.lineJoin='round';
  finger(38,-19,30,11,-1-19*s);
  finger(45,-7,42,12,-2-8*s);
  finger(47,6,47,12,2+1*s);
  finger(44,19,41,12,4+12*s);
  finger(13,16,43,16,14+33*s);
  const skin=g.createLinearGradient(25,-26,20,29);
  skin.addColorStop(0,'#ffb367');skin.addColorStop(.55,'#ffa559');skin.addColorStop(1,'#e88742');
  const top=`M${join(-16.5)} Q2 -17 12 -23 Q20 -28 38 ${-25+rest*4}`;
  const bottom=`M${join(18)} Q2 19 10 24`;
  const outline=new Path2D(top+` L43 -13 L46 0 L47 12 L42 ${25-rest*4} Q32 26 25 24 Q21 29 10 24 Q2 19 ${join(18)}`);
  g.fillStyle=skin;g.fill(outline);
  g.lineWidth=1.65;g.strokeStyle='#361a0c';
  g.stroke(new Path2D(top+bottom));
  g.save();
  g.clip(outline);
  g.fillStyle='#93411a30';
  g.fill(new Path2D('M5 18 Q2 7 11 2 Q24 -3 32 19 Q24 9 18 12 Q9 12 5 18 M16 -21 Q23 -9 19 -2 Q13 -11 16 -21'));
  g.restore();
  g.globalAlpha*=s;
  g.strokeStyle='#ac562b';g.lineWidth=1.1;
  g.stroke(new Path2D('M37 -19 Q29 -10 32 6 M33 20 Q22 7 11 13 M26 1 Q21 -4 20 -15'));
  g.fillStyle='#be5e283f';
  g.fill(new Path2D('M4 13 Q13 3 28 16 Q21 11 4 13 M15 -20 L32 -18 Q25 -24 15 -20'));
}

let pending:Promise<Artwork[]>|undefined;
export const player={
  id:'knock',
  load:()=>pending??=prepare(),
  draw(g:Context,art:readonly Artwork[],state:Acting){
    g.save();
    // Замыкаем короткий стык контура брюк под подвижной рукой.
    g.beginPath();g.moveTo(-82,-385);g.lineTo(-82,-371);
    g.strokeStyle='#21130d';g.lineWidth=2;g.stroke();
    mainCharacter.draw(g,art,state);
    g.restore();
    const wrist=armAnchors({x:0,y:0},state).wrist;
    place(g,{...wrist,rotation:wrist.rotation-(state.wrist??0)});
    // Переход от предплечья к повёрнутой кисти.
    g.fillStyle='#fa9f51';g.fillRect(-8,-15,14,32);
    g.rotate((state.wrist??0)*Math.PI/180);
    palm(g,state.spread,state.wrist??0);
  },
};
