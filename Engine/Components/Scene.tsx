import type {CSSProperties, ReactNode} from 'react';
import {attach, type Point, type Transform} from './Motion';

export type Camera = {target:Point; zoom:number; frame?:Point};
const center={x:960,y:540};

// Глубина меняет смещение плоскости при панорамировании. Все контактирующие
// объекты принадлежат одной плоскости, включая их тени и опоры.
export function screen(camera:Camera, pose:Transform, depth=1) {
  const {target,zoom,frame=center}=camera;
  return attach({...frame,scale:zoom},pose,{
    x:center.x+(target.x-center.x)*depth, y:center.y+(target.y-center.y)*depth,
  });
}

export function Plane({camera,depth=1,children,style}:{
  camera:Camera; depth?:number; children:ReactNode; style?:CSSProperties;
}) {
  const {x,y,scale}=screen(camera,{x:0,y:0},depth);
  return <div style={{position:'absolute',inset:0,transformOrigin:'0 0',
    transform:`translate(${x}px,${y}px) scale(${scale})`,...style}}>{children}</div>;
}

export function contactShadow({x,y}:Point, width:number, height:number, strength=.6):CSSProperties {
  return {position:'absolute',left:x-width/2,top:y-height/2,width,height,opacity:strength,
    background:'radial-gradient(ellipse,#170c08 0%,#1c0b07b0 39%,transparent 71%)'};
}

export function light(brightness:number, contrast:number, warmth:number):CSSProperties {
  return {filter:`brightness(${brightness}) contrast(${contrast}) sepia(${warmth})`};
}
