import {clamp, defineCharacter, joint, masked, type Artwork, type Context} from '../../../../../Engine/Components/Character';
import {attach, type Transform} from '../../../../../Engine/Components/Motion';
import {drawGrip, type Pinch} from './Grip';
import {head, type Face} from './Head';

export type State =
  | {direction: 'front' | 'profile' | 'back'}
  | ({direction: 'quarter'; lean?: number; tilt?: number; shoulder?: number; elbow?: number;
      wrist?:number; pinch?:Pinch; raisedArm?:boolean;
    } & Face);

export type Quarter = Extract<State,{direction:'quarter'}>;
const waist = {x:619,y:421}, shoulder = {x:531,y:249}, elbow = {x:506,y:378};
const base = {x:600,y:1013};
const leanAngle = (s:Quarter)=>clamp(s.lean ?? 0,-3,3);
const armAngle = (s:Quarter)=>clamp(s.shoulder ?? 0,s.raisedArm ? -86 : -36,12);
const wristAngle = (s:Quarter)=>clamp(s.wrist ?? 0,-12,12);
const bendAngle = (s:Quarter)=>clamp(s.elbow ?? 0,0,114);

export function armAnchors(root:Transform, s:Quarter) {
  const torso = attach(root,{...waist, rotation:leanAngle(s)},base);
  const upper = attach(torso,{...shoulder, rotation:armAngle(s)},waist);
  const lower = attach(upper,{...elbow, rotation:-bendAngle(s)},shoulder);
  const wrist=attach(lower,{x:511,y:501,rotation:90+wristAngle(s)},elbow);
  return {torso, upper, lower, wrist, grip:attach(wrist,{x:58,y:-17})};
}

const views = {
  front: [25, 420, 235], profile: [780, 1100, 942], back: [1100, 1500, 1293],
};

function quarter(g: Context, sheet: Artwork, master: Artwork, state: Quarter) {
  const sprite = () => g.drawImage(sheet,425,0,350,1024,425,0,350,1024);
  const paint = (d: string, color: string, line = 0) => {
    const path = new Path2D(d);
    g.fillStyle = color;
    g.fill(path);
    if (line) {
      g.lineWidth = line;
      g.strokeStyle = '#1c0c04';
      g.stroke(path);
    }
  };
  // Неподвижная опора от пояса до ботинок. Дорисовка ткани под исходной кистью.
  // Подложка перекрывает стык маски брюк с восстановленной частью бедра.
  paint('M543 489 L598 506 L561 667 L521 652Z','#67432c');
  masked(g,'M553 411 H685 L696 478 L703 800 L770 1018 H430 V620 L516 639 L564 606 L575 507 L546 487Z',sprite);
  const cloth = g.createLinearGradient(533,490,580,528);
  cloth.addColorStop(0,'#492d1b');
  cloth.addColorStop(.55,'#66412a');
  cloth.addColorStop(1,'#6b452c');
  g.fillStyle = cloth;
  g.fill(new Path2D('M554 422 Q540 455 536 504 L520 611 L518 650 L552 627 L568 580 L581 500 L558 478 L566 430Z'));
  paint('M541 477 L563 471 L557 487 L539 489Z','#54301c',1);
  paint('M528 568 Q536 531 558 509 L546 527Z','#482918');
  paint('M555 426 Q537 471 537 505 L520 610 L518 632 Q522 590 546 494Z','#44281a');
  paint('M555 424 Q537 471 537 505 L520 604 L518 635','#0000',2);
  paint('M554 411 H683 L690 434 L545 432Z','#49281a');
  joint(g,waist.x,waist.y,leanAngle(state),()=>{
    // Рюкзак, дальняя рука и рубашка двигаются вместе.
    masked(g,'M425 166 H542 L571 163 L626 192 L635 166 L715 168 L775 604 H703 L691 444 L686 438 L549 431 L533 426 L531 408 L478 393 L477 423 H425Z',sprite);
    paint('M473 254 Q475 215 508 215 L549 219 L547 425 Q518 428 477 419 Q456 390 473 254Z','#452b1a',2);
    paint('M503 213 Q548 211 570 239 L551 352 L547 400 L525 421 L492 415Z','#281509');
    paint('M556 102 L597 122 L583 169 Q553 161 556 102Z','#1d0e08',1);
    paint('M608 173 L634 167 L646 195 L608 208Z','#4b180a',1);
    paint('M562 103 L632 132 L626 194 L558 165Z','#ffa75a',1.8);
    paint('M567 112 L631 138 Q629 174 614 168 Q591 157 567 129Z','#9b4b1a');
    masked(g,'M495 195 L534 157 Q547 153 573 166 L627 194 L631 168 L658 181 L670 267 L585 248 L495 213Z',sprite);
    joint(g,595,137,clamp(state.tilt ?? 0,-7,7),()=>{
      g.save();
      g.translate(477,10);
      g.scale(.2,.2);
      head(g,master,state);
      g.restore();
    });
    joint(g,shoulder.x,shoulder.y,armAngle(state),()=>{
      const bend = bendAngle(state);
      // Один скруглённый контур от участка под манжетой до начала растрового предплечья.
      const a = bend*Math.PI/180;
      g.save();
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(513,305);
      const endX = elbow.x+54*Math.sin(a)-Math.cos(a);
      const endY = elbow.y+54*Math.cos(a)+Math.sin(a);
      g.arcTo(elbow.x,elbow.y,endX,endY,31);
      g.lineTo(endX,endY);
      const skin = g.createRadialGradient(508,375,7,506,380,36);
      skin.addColorStop(0,'#fba455');
      skin.addColorStop(.7,'#f69d50');
      skin.addColorStop(1,'#f7a256');
      g.strokeStyle='#210f07'; g.lineWidth=53; g.stroke();
      // Перекрываем поперечный торец обводки, сохраняя две боковые линии.
      g.lineTo(endX+2*Math.sin(a),endY+2*Math.cos(a));
      g.strokeStyle=skin; g.lineWidth=49; g.stroke();
      g.restore();
      joint(g,elbow.x,elbow.y,-bend,()=>{
        const fingers = () => masked(g,'M478 424 H534 L527 464 L529 503 Q550 523 553 530 Q566 574 554 571 Q550 570 541 546 L542 570 Q559 593 552 597 Q550 598 547 596 Q547 603 537 598 L521 591 L501 576 L490 491 L475 444Z',sprite);
        if (!state.pinch) fingers();
        else {
          masked(g,'M465 399 H540 V499 H465Z',fingers);
          drawGrip(g,state.pinch,wristAngle(state));
        }
      });
      // Складки собираются над сгибом, длина костей не меняется.
      const lift = 54*Math.sin(a*.78);
      const seam = 360-lift;
      masked(g,`M479 ${seam} L481 316 L488 278 Q484 232 510 210 Q531 192 551 207 Q579 221 580 270 L${545+lift*.23} ${seam}Z`,sprite);
      g.save();
      g.translate(lift*.17,-lift);
      const fold=clamp((bend-98)/16);
      joint(g,504,379,-10*fold,()=>{
        masked(g,`M477 402 Q462 398 470 374 L466 365 L480 355 Q496 328 547 354 L537 371
          Q548 391 537 ${398-5*fold} Q534 ${402-4*fold} 529 ${399-3*fold} Q506 379 477 402Z`,sprite);
      });
      g.restore();
    });
  });
}

export const mainCharacter = defineCharacter<State>(
  'main', [require('./Turnaround.png'),require('./Master.png')],
  (g,[sheet,master],state)=>{
    if (state.direction === 'quarter') {
      g.translate(-base.x,-base.y);
      quarter(g,sheet,master,state);
    } else {
      const [left,right,center] = views[state.direction];
      g.drawImage(sheet,left,0,right-left,1024,left-center,-1013,right-left,1024);
    }
  },
  (sheet,index)=>{
    if (index !== 0) return;
    const g = sheet.getContext('2d')!;
    const pixels = g.getImageData(0,0,sheet.width,sheet.height);
    for (let i=3;i<pixels.data.length;i+=4) {
      // Мягкий переход к коже сустава только внутри начала предплечья.
      const x = (i >> 2) % sheet.width;
      const y = Math.floor((i >> 2) / sheet.width);
      const blend = x>=478 && x<=534 && y>=424 && y<432 ? (y-424)/8 : 1;
      pixels.data[i] = 255*clamp((pixels.data[i]-25)/195)*blend;
    }
    g.putImageData(pixels,0,0);
  },
);
