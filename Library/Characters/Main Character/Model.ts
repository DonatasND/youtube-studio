import {clamp, defineCharacter, joint, masked, type Artwork, type Context} from '../../../Engine/Components/Character';
import {head, type Face} from './Head';

export type State =
  | {direction: 'front' | 'profile' | 'back'}
  | ({direction: 'quarter'; lean?: number; tilt?: number; shoulder?: number; elbow?: number} & Face);

const views = {
  front: [25, 420, 235], profile: [780, 1100, 942], back: [1100, 1500, 1293],
};

function quarter(g: Context, sheet: Artwork, master: Artwork, state: Extract<State,{direction:'quarter'}>) {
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
  joint(g,619,421,clamp(state.lean ?? 0,-3,3),()=>{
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
    joint(g,531,249,clamp(state.shoulder ?? 0,-36,12),()=>{
      joint(g,506,378,-clamp(state.elbow ?? 0,0,114),()=>{
        paint('M478 403 Q475 355 507 354 Q536 357 531 409 L527 422 L481 421Z','#ef974c',2);
        masked(g,'M478 399 Q503 383 531 401 Q534 416 527 464 L529 503 Q550 523 553 530 Q566 574 554 571 Q550 570 541 546 L542 570 Q559 593 552 597 Q550 598 547 596 Q547 603 537 598 L521 591 L501 576 L490 491 L475 444Z',sprite);
      });
      masked(g,'M479 408 L467 396 L466 363 L480 345 L481 316 L488 278 Q484 232 510 210 Q531 192 551 207 Q579 221 580 270 L549 357 L537 371 L542 399 L530 410 Q505 383 479 408Z',sprite);
    });
  });
}

export const mainCharacter = defineCharacter<State>(
  'main', [require('./Turnaround.png'),require('./Master.png')],
  (g,[sheet,master],state)=>{
    if (state.direction === 'quarter') {
      g.translate(-600,-1013);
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
      pixels.data[i] = 255*clamp((pixels.data[i]-25)/195);
    }
    g.putImageData(pixels,0,0);
  },
);
