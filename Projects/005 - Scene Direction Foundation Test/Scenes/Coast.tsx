import {AbsoluteFill, Img} from 'remotion';
import {Plane} from '../../../Engine/Components/Scene';
import {attach,followPath,lanePose,track,type Point} from '../../../Engine/Components/Motion';
import {Roadway} from '../../../Library/Vehicles/Roadway';

const landscape=require('../Assets/Coast.png');
const path=[{x:-530,y:255},{x:430,y:255},{x:420,y:1200},{x:1840,y:1200}] as const;
export function axis(t:number) {
  if(t<0) return {x:-530+t*2880,y:255,rotation:0};
  if(t>1) return {x:1840+(t-1)*4260,y:1200,rotation:0};
  return followPath(path,t);
}
const strip=Array.from({length:251},(_,i)=>axis((i-60)/150));

export function coastCar(f:number) {
  const t=track(f,[0,179],[-.12,1.025],'linear');
  return {...lanePose(axis(t),181),scale:.67};
}
export function project(p:Point) {
  const scale=1300/(1300+p.y);
  return {x:960+p.x*scale,y:321+620*scale,scale};
}
const pines=Array.from({length:115},(_,i)=>({
  x:(i*653)%2400-220,height:18+(i*137)%109,dx:((i*73)%85)-45,
}));

export function Coast({frame:f}:{frame:number}){
  const car=coastCar(f);
  const camera={target:{x:track(f,[0,179],[887,1040]),y:540},zoom:1.115};
  return <AbsoluteFill style={{background:'#db9651'}}>
    <Plane camera={camera} depth={.22}>
      <Img src={landscape} style={{width:1920,height:1080}}/>
    </Plane>
    <Plane camera={camera}>
      <svg width={1920} height={1080} style={{overflow:'visible'}}>
        <Roadway sideView strip={strip} car={car} project={project}/>
        {strip.filter((_,i)=>i%8===0).map((a,i)=>{
          const p=project(attach(a,{x:0,y:229}));
          return <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.scale})`}>
            <path d="M0 0L-39 6L-36 11L4 2" fill="#452a2090"/>
            <rect x="-4" y="-35" width="9" height="36" rx="2" fill="#ebcf98" stroke="#432926" strokeWidth="2"/>
            <path d="M-4 -28H5V-17H-4Z" fill="#9e462c"/>
          </g>;
        })}
      </svg>
    </Plane>
    <Plane camera={camera} depth={1.6} style={{filter:'blur(2px)'}}>
      <svg width={1920} height={1080} style={{overflow:'visible'}}>
        {pines.map(({x,height:h,dx},i)=><path key={i} fill={i%3?'#1e3228':'#504421'}
          d={`M${x} 1115 q0 -80 ${dx} ${-h-34} q${-dx+22} 85 24 ${h+34}`}/>)}
      </svg>
    </Plane>
  </AbsoluteFill>;
}
