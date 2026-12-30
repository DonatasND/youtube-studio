import type {CSSProperties,ReactNode} from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {track,type Point} from './Motion';

type Cue={from:number; duration:number; edge?:number; style?:CSSProperties; accent?:string};
const gold='#ffb968';
export function Reveal({from,duration,edge=14,style,children}:Cue & {children:ReactNode}) {
  const f=useCurrentFrame()-from;
  if(f<0 || f>=duration) return null;
  const k=Math.min(Math.max(0,edge),(duration-1)/2);
  const opacity=k>0?track(Math.min(f,duration-1-f),[0,k],[0,1]):1;
  return <div style={{position:'absolute',color:'#fff4db',fontFamily:'Segoe UI, sans-serif',opacity,...style}}>{children}</div>;
}

export function TitleCard({title,kicker,period,accent=gold,style,...cue}:Cue & {
  title:string;kicker:string;period?:boolean;
}) {
  const f=useCurrentFrame()-cue.from;
  const width=track(f,[0,Math.max(1,cue.duration*.4)],[0,260]);
  return <Reveal {...cue} style={{inset:0,background:period?'#031624aa':'#020b13c9',...style}}>
    <AbsoluteFill style={{alignItems:'center',justifyContent:'center'}}>
      <div style={{fontSize:30,fontWeight:600,letterSpacing:7,color:accent}}>{kicker}</div>
      <div style={{fontFamily:'Georgia,serif',fontSize:period?82:116,margin:'22px 0 38px'}}>{title}</div>
      <div style={{width,height:3,background:accent}}/>
    </AbsoluteFill>
  </Reveal>;
}

type Stop=Point & {label:string};
export function RouteMap({land,route,accent=gold,fill='#244754',style,...cue}:Cue & {
  land:string;route:Stop[];fill?:string;
}) {
  const p=track(useCurrentFrame()-cue.from,[0,Math.max(1,cue.duration*.68)],[0,1]);
  return <Reveal {...cue} style={{width:960,...style}}>
    <svg width="100%" viewBox="0 0 960 600" overflow="visible">
      <path d={land} fill={fill} stroke="#759798" strokeWidth={2}/>
      <polyline points={route.map(s=>s.x+','+s.y).join(' ')} fill="none" stroke={accent}
        pathLength={1} strokeWidth={6} strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1-p}/>
      {route.map(({x,y,label},i)=><g key={i} transform={'translate('+x+' '+y+')'}>
        <circle r={10} stroke={accent} strokeWidth={4} fill="#071d2b"/>
        <text y={i===0 || i===route.length-1 ? -28 : 48} fill="currentColor" fontSize={30} textAnchor="middle">{label}</text>
      </g>)}
    </svg>
  </Reveal>;
}

export function Timeline({items,accent=gold,style,...cue}:Cue & {items:string[]}) {
  const p=track(useCurrentFrame()-cue.from,[0,Math.max(1,cue.duration*.67)],[0,1]);
  return <Reveal {...cue} style={{width:1200,display:'flex',justifyContent:'space-between',fontSize:28,...style}}>
    <div style={{position:'absolute',height:3,width:p*100+'%',background:accent}}/>
    {items.map((s,i)=><div key={i} style={{paddingTop:18,opacity:i<=p*(items.length-1)?1:.45}}>{s}</div>)}
  </Reveal>;
}

export function Bars({values,unit='',accent=gold,style,...cue}:Cue & {values:[string,number][];unit?:string}) {
  const p=track(useCurrentFrame()-cue.from,[0,Math.max(1,cue.duration*.35)],[0,1]);
  const max=Math.max(1,...values.map(([,v])=>v));
  return <Reveal {...cue} style={{width:480,fontSize:30,...style}}>
    {values.map(([name,v])=><div key={name} style={{marginBottom:34}}>
      <strong style={{float:'right'}}>{v} {unit}</strong>{name}
      <div style={{marginTop:14,height:9,background:'#ffffff20'}}>
        <div style={{height:'100%',background:accent,width:100*p*v/max+'%'}}/>
      </div>
    </div>)}
  </Reveal>;
}

export function Callout({target,text,accent=gold,style,...cue}:Cue & {target:Point;text:string}) {
  const p=track(useCurrentFrame()-cue.from,[0,Math.max(1,cue.duration*.24)],[0,1]);
  const {x,y}=target;
  return <Reveal {...cue} style={{fontSize:30,...style}}>
    <svg width={1} height={1} style={{position:'absolute',overflow:'visible'}}>
      <line x2={x*p} y2={y*p} stroke={accent} strokeWidth={3}/>
      <path d="M0 0L-23 -9V9Z" fill={accent} transform={'translate('+x*p+' '+y*p+') rotate('+Math.atan2(y,x)*180/Math.PI+')'}/>
    </svg>
    <div style={{position:'relative',padding:'14px 24px',background:'#09202ef5',borderLeft:'5px solid '+accent}}>{text}</div>
  </Reveal>;
}
