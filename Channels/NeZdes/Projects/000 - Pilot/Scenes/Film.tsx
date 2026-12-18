import {useLayoutEffect,useRef} from 'react';
import {cancelRender,continueRender,delayRender,useCurrentFrame} from 'remotion';

const sources:Record<string,string>={
  cast:require('../Assets/hero.png'), outside:require('../Assets/Outdoors.png'),
  props:require('../Assets/Journey.png'), room:require('../Assets/Inside.png'),
  print:require('../Assets/Print.png')
};
const layers:Record<string,HTMLCanvasElement>={};
let pending:Promise<void[]>|undefined;
const load=()=>pending??=Promise.all(Object.entries(sources).map(async ([name,url])=>{
  const im=new Image(); im.src=url; await im.decode();
  const names:Record<string,string[]>={
    cast:['read','shock','back','turn'],outside:['road','street','house','field'],
    props:['car','police','dash','door'],room:['table','tea','wall','hall'],print:['print']
  };
  names[name].forEach((key,i)=>{
    const sheet=name!=='print',w=sheet?im.width/2:im.width,h=sheet?Math.floor(im.height/2):im.height;
    const c=document.createElement('canvas');c.width=w-6;c.height=h-6;
    const g=c.getContext('2d')!;
    g.drawImage(im,-(i%2)*w-3,-Math.floor(i/2)*h-3);
    if(name==='cast'||key==='car'||key==='police'){
      const buf=g.getImageData(0,0,c.width,c.height),d=buf.data;
      for(let j=0;j<d.length;j+=4){
        const cyan=Math.min(d[j+1],d[j+2])-d[j];
        const a=Math.max(0,Math.min(1,(181-cyan)/119));
        d[j+3]=255*a;
        if(name==='cast'&&cyan>5){
          d[j+1]=Math.min(d[j+1],d[j]+4);d[j+2]=Math.min(d[j+2],d[j]+8);
          if(cyan>45)d[j+3]*=Math.max(0,(109-cyan)/64);
        }else if(a<1){d[j+1]=Math.min(d[j+1],d[j]+35);d[j+2]=Math.min(d[j+2],d[j]+40)}
      }
      g.putImageData(buf,0,0);
    }
    layers[key]=c;
  });
}));
export type C=CanvasRenderingContext2D;
export const ease=(f:number,start:number,len:number)=>{
  const t=Math.max(0,Math.min(1,(f-start)/len));return t*t*(3-2*t);
};
export const pic=(g:C,id:string,x=0,y=0,w=836,h=470)=>g.drawImage(layers[id],x,y,w,h);
export function camera(g:C,z:number,x=418,y=235){
  g.translate(418,235);g.scale(z,z);g.translate(-x,-y);
}
export function haze(g:C,x:number,y:number,w:number,h:number,color:string){
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,color);grad.addColorStop(1,color.startsWith('#')?color.slice(0,7)+'00':color.replace(/,[^,]*\)$/,',0)'));
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
}
export const seed=(i:number)=>{const a=Math.sin(i*315.74+1)*18211;return a-Math.floor(a)};
export function dust(g:C,f:number){
  for(let i=1;i<62;i++)haze(g,(seed(i)*900+f*.23)%900,seed(i+77)*490+Math.sin(i+f/39)*13,1+i%3,1+i%3,'#ffecb958');
}
export function fog(g:C,f:number,alpha:number){
  g.save();g.globalAlpha=alpha;
  for(let i=0;i<9;i++)haze(g,seed(i)*1050-100+100*Math.sin(i+f*.009),120+seed(i+10)*260,440,80+i*7,'#b3c9ce99');
  g.restore();
}
export function actor(g:C,pose:string,x:number,y:number,size:number,tilt=0,look=0){
  g.save();g.translate(x,y+size*.6);g.rotate(tilt);g.scale(size/762,size/762);g.translate(-381,-457);
  pic(g,pose,0,0,762,506);
  if(pose==='shock'&&look>0){
    for(const [cx,cy,rx,ry] of [[395,137,15,8],[459,145,8,7]]){
      g.save();g.beginPath();g.ellipse(cx,cy,rx,ry,.14,0,Math.PI*2);g.clip();
      g.drawImage(layers.shock,-look*8,0);g.restore();
    }
  }
  g.restore();
}
export function card(g:C,x:number,y:number,w:number,angle=0,flip=0,focus=1){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(w/836*Math.max(.003,Math.abs(Math.cos(flip*Math.PI))),w/836);
  g.shadowColor='#080200cc';g.shadowBlur=22;g.shadowOffsetY=12;
  g.fillStyle='#ddc9a5';g.fillRect(-428,-245,856,490);g.shadowColor='transparent';
  if(flip<.5)pic(g,'print',-418,-235);
  else{
    for(let i=0;i<750;i++){g.fillStyle='#5e351b19';g.fillRect(seed(i)*850-426,seed(i+931)*486-243,1+i%3,1)}
    haze(g,-380,220,560,270,'#80411870');haze(g,360,-240,440,200,'#8c561c60');
    g.rotate(-.08);g.scale(1.45,1.45);g.translate(-165,-50);
    g.strokeStyle='#48301f';g.lineCap='round';g.lineJoin='round';g.lineWidth=5;
    g.filter='blur('+((1-focus)*22)+'px)';
    g.stroke(new Path2D('M4 35L46 4Q32 61 24 100 M125 11C93 -16 53 60 97 55Q120 52 128 11Q109 88 71 105 M165 6L230 3Q189 43 169 105 M163 52L205 49 M315 0C266 3 216 110 267 100C308 95 330 25 260 53'));
  }
  g.restore();
}
export function hand(g:C,x:number,y:number,angle:number){
  g.save();g.translate(x,y);g.rotate(angle);g.lineWidth=2;g.strokeStyle='#33170f';
  const fill=g.createLinearGradient(0,-35,0,75);fill.addColorStop(0,'#ffbb6c');fill.addColorStop(.64,'#ac552c');fill.addColorStop(1,'#663128');
  g.fillStyle=fill;
  const shape=new Path2D('M-65 190L-32 73Q-51 26 -41 -4L-24 -44Q-18 -55 -8 -45Q0 -38 -8 -13L-13 5L18 -8Q32 -12 32 6L29 37Q28 52 9 74L6 190Z');
  g.fill(shape);g.stroke(shape);g.strokeStyle='#853e26';g.lineWidth=1.3;
  g.stroke(new Path2D('M-34 -21Q-28 -44 -18 -42Q-11 -41 -17 -21Q-25 -17 -34 -21 M-13 5Q-31 22 -21 44M-31 -8L-18 -5M-25 64L-2 66'));
  g.restore();
}
export function Film({paint}:{paint:(g:C,f:number)=>void}){
  const ref=useRef<HTMLCanvasElement>(null),frame=useCurrentFrame();
  useLayoutEffect(()=>{
    const id=delayRender('Загрузка рисунков');let alive=true;
    load().then(()=>{
      if(!alive)return;
      const g=ref.current!.getContext('2d')!;
      g.save();g.scale(1920/836,1080/470);g.fillStyle='#050608';g.fillRect(0,0,836,470);
      g.save();paint(g,frame);g.restore();
      const v=g.createRadialGradient(418,232,140,418,232,510);v.addColorStop(0,'transparent');v.addColorStop(1,'#07050887');
      g.fillStyle=v;g.fillRect(0,0,836,470);g.restore();continueRender(id);
    }).catch(cancelRender);
    return ()=>{alive=false;continueRender(id)};
  },[frame,paint]);
  return <canvas ref={ref} width={1920} height={1080}/>;
}
