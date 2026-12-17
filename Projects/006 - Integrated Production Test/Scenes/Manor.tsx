import {AbsoluteFill,Img} from 'remotion';
import {Character} from '../../../Engine/Components/Character';
import {track} from '../../../Engine/Components/Motion';
import {contactShadow,light,Plane,screen,type Camera} from '../../../Engine/Components/Scene';
import {guest,image,player} from './Actor';
import {origin,beat,hits,pose} from './Performance';

const room=require('../Assets/Manor.png');
const glass={x:1044,y:133,w:498,h:725};
const dust=Array.from({length:83},(_,i)=>({x:i*347%1920,y:i*271%1080,i}));

function fault(i:number) {
  const seed=(j:number)=>Math.sin(i*53.16+j*71.73)*Math.cos(i*13.4+j*72.544);
  const a=i*2.399+.48+seed(16)*.16;
  const facialRay=Math.sin(a)<-.45 && Math.cos(a)>-.34;
  const length=facialRay?54+(i*7)%28:95+(i*61)%226;
  const p=(u:number,v:number)=>[origin.x+Math.cos(a)*u-Math.sin(a)*v,origin.y+Math.sin(a)*u+Math.cos(a)*v].join(',');
  const points=Array.from({length:10},(_,j)=>p(length*(j+.34*seed(j)*Math.min(j,1))/9,
    (seed(j)*8+Math.sin(j*.9+i)*8)*Math.min(j*.38,1)));
  const branch=points[4]+' '+p(length*.54,17)+' '+p(length*.64,23)+' '+p(length*.7,39);
  return [points.join(' '),branch];
}
const cracks=Array.from({length:16},(_,i)=>fault(i));
function Glass({f}:{f:number}){
  const pulse=beat(f);
  return <svg width={1920} height={1080} style={{position:'absolute',inset:0}}>
    <defs>
      <clipPath id="silver"><rect x={glass.x} y={glass.y} width={glass.w} height={glass.h}/></clipPath>
      <radialGradient id="spark"><stop stopColor="#ffffff"/><stop offset=".25" stopColor="#90faff" stopOpacity=".73"/>
        <stop offset="1" stopColor="#66dcff" stopOpacity="0"/></radialGradient>
    </defs>
    <g clipPath="url(#silver)">
      <path d="M1044 550L1280 133H1354L1044 673Z M1044 705L1375 133H1389L1044 730Z" fill="#c6fffe" opacity=".052"/>
      <rect x={glass.x} y={glass.y} width={glass.w} height={glass.h} stroke="#132528" strokeWidth="8" fill="#1e658c" fillOpacity=".095"/>
      {cracks.map((lines,i)=>{
        const start=hits[i<5?0:i<10?1:2];
        if(f<start) return null;
        return lines.map((points,j)=><g key={i+'-'+j} opacity={track(f,[start,start+15],[1,j?.32:.61])}>
          {['#082233','#c7ffff'].map((stroke,k)=><polyline key={k} points={points} fill="none" stroke={stroke}
            pathLength="1" strokeDasharray="1" strokeDashoffset={track(f,[start+j*2,start+6+j*2],[1,0],'out')}
            strokeWidth={(j?.56:1)*(k?.92:1.9)} transform={`translate(${k} 0)`}/>)}
        </g>);
      })}
      {f>=342 && <g transform={`translate(${origin.x} ${origin.y})`}>
        <path d="M-21 -10L-6 -19L14 -13L26 1L12 17L-8 12Z M-33 11L-26 -21L-9 -29L6 -28L31 -20L35 6L23 24L-7 22L-22 28Z"
          stroke="#c6f5ff" fill="#abebff33" opacity=".63" strokeWidth="1.1"/>
        <path d="M-15 -13L0 0L-6 -19M14 -13L0 0L26 1M-21 -10L-33 11L0 0" fill="#c6f6ff77"/>
      </g>}
      <circle cx={origin.x} cy={origin.y} r="126" fill="url(#spark)" opacity={pulse*(f<540?.53:.15)}/>
    </g>
  </svg>;
}

export function Manor({f,camera}:{f:number;camera:Camera}) {
  const gone=f>=540, reflected=screen(camera,image);
  const pane=screen(camera,glass);
  const flash=track(f,[530,533,535,539],[0,.8,.91,0]);
  const dark=track(f,[535,539,546,578,704,719],[0,1,1,0,0,1]);
  const flicker=.84+.08*Math.sin(f*.23)+.07*Math.sin(f*.41);
  return <AbsoluteFill style={{background:'#061022'}}>
    <Plane camera={camera}>
      <Img src={room} style={{width:1920,height:1080}}/>
      <div style={{position:'absolute',left:1430,top:119,width:740,height:900,opacity:flicker,
        background:'radial-gradient(ellipse,#ff93284a,transparent 65%)'}}/>
      {!gone && <>
        <div style={contactShadow({x:guest.x+100,y:guest.y+9},546,67,.67)}/>
        {[-42,62].map(dx=><div key={dx} style={contactShadow({x:guest.x+dx,y:guest.y+(dx<0?-1:-8)},131,23,1)}/>)}
      </>}
    </Plane>
    {!gone && <AbsoluteFill style={{filter:'brightness(.83) contrast(1.09) saturate(.87) drop-shadow(-3px -1px 2px #a5e5ff78)'}}>
      <Character model={player} {...screen(camera,guest)} state={pose(f,false)}/>
    </AbsoluteFill>}
    <AbsoluteFill style={{clipPath:`inset(${pane.y}px ${1920-pane.x-glass.w*camera.zoom}px ${1080-pane.y-glass.h*camera.zoom}px ${pane.x}px)`}}>
    <AbsoluteFill style={{transform:'scaleX(-1)',transformOrigin:reflected.x+'px 0',
      ...light(gone?.77:.79,1.12,.025),opacity:.95}}>
      <Character model={player} {...reflected} state={pose(f,true)}/>
    </AbsoluteFill>
    </AbsoluteFill>
    <Plane camera={camera}><Glass f={f}/></Plane>
    <Plane camera={camera} depth={1.16}>
      {dust.map(({x,y,i})=><div key={i} style={{position:'absolute',left:x+34*Math.sin(f*.009+i),top:y-40*Math.cos(f*.011+i),
        width:1+i%4,height:1+i%4,borderRadius:'50%',background:'#ffebbf',filter:'blur(1px)',opacity:.23+.2*Math.sin(i+f*.036)}}/>)}
    </Plane>
    <AbsoluteFill style={{background:'linear-gradient(112deg,#2268a835,transparent 65%,#fe7f1917),radial-gradient(ellipse,transparent 37%,#03041480)'}}/>
    <AbsoluteFill style={{background:'#c1f3ff',opacity:flash+beat(f)*(f<540?.06:0)}}/>
    <AbsoluteFill style={{background:'#010610',opacity:dark}}/>
  </AbsoluteFill>;
}
