import {clamp, joint, masked, type Artwork, type Context} from '../../../../../Engine/Components/Character';

// Координаты в пикселях Master.png. Волосы и форма головы остаются единым слоем.
const contour = `M 640 29 Q735 -31 806 51 Q847 94 828 147
 Q875 64 795 16 C859 21 891 86 878 129 Q928 115 954 179
 Q1010 235 973 282 Q982 238 958 213 Q977 269 948 319
 C963 355 1022 350 1007 306 C1036 347 997 389 951 379
 Q993 454 920 503 Q948 484 922 444 Q928 492 887 506 Q870 551 855 566
 Q844 629 820 658 C808 719 801 724 719 720 Q667 720 614 693
 C481 640 496 644 464 534 Q437 557 418 544 Q439 607 445 627 L423 620 Q404 701 410 707 Q380 702 361 649
 Q340 679 369 681 Q309 683 336 622 C301 637 264 601 278 559
 Q282 592 315 580 Q350 565 302 520 Q273 487 286 479 Q270 509 299 525
 C253 514 248 466 263 422 Q224 432 238 465 Q197 427 246 375
 Q221 377 215 351 Q230 373 268 353 L252 334 Q195 288 247 239
 Q231 289 286 285 Q305 223 318 205 Q276 229 291 263 Q260 210 333 167
 Q287 125 321 97 Q294 146 389 134 L422 108 Q391 62 451 30
 Q408 70 457 89 L483 74 Q520 21 578 32 Q505 22 466 66 Q514 -10 640 29Z`;

const moods = {
  // Подъём бровей слева и справа, наклон, раскрытие век, улыбка, раскрытие рта, полуширина
  Neutral:   [0, 0, 0, 1, 0, 0, 84],
  Interest:  [23, 5, 2, 1.09, 6, 0, 87],
  Happiness: [5, 6, 3, .81, 24, 19, 99],
  Concern:   [4, 4, -10, .96, -13, 3, 73],
  Fear:      [24, 21, -11, 1.35, -14, 33, 72],
  Surprise:  [19, 16, -3, 1.19, -2, 21, 61],
};
export type Expression = keyof typeof moods;
export type Face = {
  expression?: Expression;
  intensity?: number;
  gaze?: readonly [number, number];
  blink?: number;
};

function eye(g: Context, far: boolean, openness: number, gaze: readonly number[]) {
  g.save();
  g.translate(far ? 810 : 614, far ? 398 : 380);
  g.rotate(far ? .14 : -.086);
  if (far) g.scale(-.78, .96);
  const h = 25 * openness;

  const edge = `M-52 -1 Q-26 20 53 12`;
  const lid = `M-52 -1 C-28 ${13-1.66*h} 34 ${17-1.83*h} 53 12`;
  const shape = lid + ' Q-26 20 -52 -1Z';
  g.lineCap = 'round';
  g.strokeStyle = '#a9551d';
  g.lineWidth = 2;
  g.stroke(new Path2D(`M-49 ${-6-h*.65} Q5 ${-17-h*1.89} 43 ${-5-h*.63}`));
  if (h > 1) {
    masked(g, shape, () => {
      g.fillStyle = '#fff0d9';
      g.fillRect(-60, -55, 120, 85);
      const x = (far ? -1 : 1) * ((far ? -8 : -1) + clamp(gaze[0], -1, 1)*19);
      const y = -2 + clamp(gaze[1], -1, 1)*9;
      const iris = g.createLinearGradient(0, y-15, 0, y+21);
      iris.addColorStop(0, '#160b05');
      iris.addColorStop(1, '#92420e');
      g.translate(x, y);
      g.scale(far ? 1.14 : 1, 1);
      const disc = (x: number, y: number, r: number, color: string | CanvasGradient) => {
        g.fillStyle = color;
        g.beginPath(); g.arc(x, y, r, 0, 2*Math.PI); g.fill();
      };
      disc(0, 0, 24, '#190d05');
      disc(0, 0, 21, iris);
      disc(0, -2, 12, '#080400');
      disc(far ? 10 : -10, -6, 3.3, '#fffefa');
      disc(far ? -12 : 12, -6, 3, '#fffefa');
    });
  }
  g.strokeStyle = '#843c18';
  g.lineWidth = 1.5;
  g.stroke(new Path2D(edge));
  g.strokeStyle = '#100802';
  g.lineWidth = 6;
  g.stroke(new Path2D(lid));
  g.fillStyle = '#100802';
  g.fill(new Path2D(lid + ` C36 ${12-2.17*h} -24 ${10-1.88*h} -63 -3Z`));
  g.restore();
}

export function head(g: Context, master: Artwork, state: Face) {
  masked(g, contour, () => {
    g.drawImage(master, 0, 0);
    const values = moods[state.expression ?? 'Neutral'].map((v,i) =>
      moods.Neutral[i] + (v-moods.Neutral[i])*clamp(state.intensity ?? 1));
    const [left, right, angle, open, smile, gap, width] = values;
    // Маски ограничены глазницами, не затрагивают линию носа и прядь над лбом.
    const skin = g.createLinearGradient(523, 0, 885, 0);
    skin.addColorStop(0, '#fea857');
    skin.addColorStop(.55, '#ffab5d');
    skin.addColorStop(1, '#f69442');
    g.fillStyle = skin;
    g.fill(new Path2D('M508 353 Q549 292 602 294 L618 299 L739 301 L742 359 L704 387 L671 402 L560 397Z'));
    g.fill(new Path2D('M766 383 L789 317 L861 317 L882 356 L874 408 L834 420 L782 410Z'));
    const brow = (path: string, x: number, y: number, rise: number, turn: number) => {
      g.save();
      g.translate(0,-rise);
      joint(g,x,y,turn,()=>masked(g,path,()=>g.drawImage(master,0,0)));
      g.restore();
    };
    brow('M522 348 Q562 285 610 296 L710 315 Q735 318 705 347 C630 339 601 305 522 348',620,322,left,angle);
    brow('M777 358 L792 328 L857 324 Q882 330 882 373 Q872 345 825 357Z',824,344,right,-angle);
    const opening = open*(1-clamp(state.blink ?? 0));
    eye(g,false,opening,state.gaze ?? [0,0]);
    eye(g,true,opening,state.gaze ?? [0,0]);
    g.fillStyle = '#fda557';
    g.fill(new Path2D('M621 552 Q637 543 655 554 L775 558 L810 565 L812 580 L653 577 L620 560Z'));
    g.save();
    g.translate(717,565);
    g.rotate(.085);
    const lip = `M${-width} ${-smile} C${-width*.6} 4 ${width*.55} -4 ${width} ${-smile}`;
    const mouth = lip + ` C${width*.68} ${gap*1.35+smile*.32+2} ${-width*.68} ${gap*1.35+smile*.32-2} ${-width} ${-smile}Z`;
    g.fillStyle = '#41130d';
    g.fill(new Path2D(mouth));
    if (gap > 1) masked(g,mouth,()=>{
      g.fillStyle = '#ab4832';
      g.beginPath();g.ellipse(0,gap+4,width*.7,gap*.38,0,0,Math.PI*2);g.fill();
      if (smile>0) {
        g.fillStyle = '#fff1de';
        g.fill(new Path2D(`M-98 -40 H98 L90 ${-smile} Q0 ${gap+smile} -90 ${-smile}Z`));
      }
    });
    g.lineWidth=3.7;
    g.lineJoin='round';
    g.strokeStyle='#270c03';
    g.stroke(new Path2D(mouth));
    for (const sign of [-1,1]) {
      g.fillStyle='#321404';
      g.beginPath(); g.ellipse(sign*width,-smile,5,3,-sign*.45,0,Math.PI*2); g.fill();
    }
    g.restore();
  });
}
