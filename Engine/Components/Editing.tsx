import type {ReactNode} from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {track,type Point} from './Motion';
import type {Camera} from './Scene';

// Keep one action clock across both shots. Match a world anchor to a screen point.
export function matchCamera(target:Point, frame:Point, zoom:number):Camera {
  return {target,frame,zoom};
}

type CutProps={at:number; before:ReactNode; after:ReactNode} & (
  {kind:'cut'} | {kind:'dissolve'; frames:number} | {kind:'light'; frames:number; color?:string} |
  {kind:'cover'; frames:number; foreground:ReactNode}
);

export function Cut(props:CutProps) {
  const f=useCurrentFrame()-props.at;
  if(props.kind==='cut') return <>{f<0?props.before:props.after}</>;
  const half=Math.max(1,props.frames/2);
  const p=track(f,[-half,half],[0,1]);
  if(props.kind==='dissolve') return <>
    {p<1 && props.before}
    {p>0 && <AbsoluteFill style={{opacity:p}}>{props.after}</AbsoluteFill>}
  </>;
  return <>
    {f<0?props.before:props.after}
    {p>0 && p<1 && (props.kind==='light'
      ? <AbsoluteFill style={{background:props.color??'#fff1ca',opacity:1-Math.abs(2*p-1)}}/>
      : <AbsoluteFill style={{transform:'translateX('+(100-200*p)+'%)'}}>{props.foreground}</AbsoluteFill>)}
  </>;
}

// Stateless particles, reproducible on seeking and parallel rendering.
export function Drift({count=70,color='#f6dca7',speed=1}:{count?:number;color?:string;speed?:number}) {
  const f=useCurrentFrame()*speed;
  return <svg width="100%" height="100%" style={{position:'absolute',inset:0}} viewBox="0 0 1920 1080">
    {Array.from({length:count},(_,i)=><circle key={i} fill={color} opacity={.22+.17*Math.sin(i+f/20)}
      cx={((i*751+f*(1+i%5/4))%2000+2000)%2000-40} cy={i*433%1100+18*Math.sin(i+f/36)} r={1+i%4}/>)}
  </svg>;
}
