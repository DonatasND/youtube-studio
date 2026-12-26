import {AbsoluteFill, Sequence, Html5Audio, Img, useCurrentFrame, useRemotionEnvironment} from 'remotion';
import project from '../Project.json';
import {Phone, Props} from './Inserts';
import {Door} from './001 - Door';
import {Bus} from './002 - Bus';
import {Warning} from './003 - Warning';
import {Rack} from './004 - Rack';
import {Shift} from './005 - Shift';
import {Visit} from './006 - Visit';
import {Marker} from './007 - Marker';
import {Offer} from './008 - Offer';
import {Echo} from './009 - Echo';
import {Choice} from './010 - Choice';
import {Reply} from './011 - Reply';
import {Morning} from './012 - Morning';

export type Shot = [number,number,string?,string?];
const shots = [Door, Bus, Warning, Rack, Shift, Visit, Marker, Offer, Echo, Choice, Reply, Morning].flat();
const sheets: string[] = [
  require('../Assets/1.png'),
  require('../Assets/2.png'),
  require('../Assets/3.png'),
  require('../Assets/4.png'),
  require('../Assets/5.png'),
  require('../Assets/6.png'),
  require('../Assets/7.png'),
  require('../Assets/8.png'),
  require('../Assets/9.png'),
  require('../Assets/10.png'),
  require('../Assets/11.png'),
  require('../Assets/12.png'),
  require('../Assets/13.png'),
  require('../Assets/14.png'),
  require('../Assets/15.png'),
  require('../Assets/16.png'),
  require('../Assets/17.png'),
  require('../Assets/18.png'),
  require('../Assets/19.png'),
  require('../Assets/20.png'),
  require('../Assets/21.png'),
  require('../Assets/22.png'),
  require('../Assets/23.png'),
  require('../Assets/24.png'),
  require('../Assets/25.png'),
  require('../Assets/26.png'),
  require('../Assets/27.png'),
  require('../Assets/28.png'),
  require('../Assets/29.png'),
  require('../Assets/30.png'),
  require('../Assets/31.png'),
  require('../Assets/32.png'),
  require('../Assets/33.png'),
  require('../Assets/34.png'),
  require('../Assets/35.png'),
  require('../Assets/36.png'),
  require('../Assets/37.png'),
  require('../Assets/38.png'),
  require('../Assets/39.png'),
  require('../Assets/40.png'),
  require('../Assets/41.png'),
  require('../Assets/42.png'),
  require('../Assets/43.png'),
  require('../Assets/44.png'),
  require('../Assets/45.png'),
  require('../Assets/46.png'),
];
const voice = require('../Audio/Narration.mp3');
// Границы в тихих паузах. Обе вставки имеют ровно столько же отсчётов, сколько оригинал.
const corrections = [
  {from:11143,end:11254,src:require('../Audio/WarningC02.wav')},
  {from:43565,end:43640,src:require('../Audio/Shelf.wav')},
];
const sound = require('../Audio/Atmosphere.mp3');
const fill = {position:'absolute',inset:0} as const;
const ease = (u:number) => (1-Math.cos(Math.PI*Math.max(0,Math.min(1,u))))/2;

export function Panel({id,active=true}:{id:number;active?:boolean}) {
  if(id===89||id===177)return <Img pauseWhenLoading={active} src={sheets[id===89?22:44]} style={{...fill,width:'100%',height:'100%'}}/>;
  const index=id-1;
  return <div style={{...fill,overflow:'hidden'}}>
    <Img pauseWhenLoading={active} src={sheets[Math.floor(index/4)]} style={{position:'absolute',width:'204%',height:'204%',
      left:index%2?'-103%':'-1%',top:index%4>1?'-103%':'-1%'}}/>
  </div>;
}

export const Film = () => {
  const {isStudio}=useRemotionEnvironment();
  const frame=useCurrentFrame();
  const index=shots.reduce((n,shot,j)=>shot[0]<=frame?j:n,0);
  const [at,id,mode='',line='']=shots[index];
  const end=shots[index+1]?.[0]??project.durationInFrames;
  const t=(frame-at)/30, time=frame/30, progress=ease((frame-at)/(end-at));
  const zoom:Record<string,number>={sill:1.16,close:1.105,detail:1.15,right:1.17,left:1.17,bag:1.18,shelf:1.19,eye:1.16,flash:1.12,photo:1.02};
  const focus:Record<string,string>={sill:'50% 5%',right:'92% 55%',left:'8% 45%',bag:'12% 95%',shelf:'18% 0%',detail:'48% 72%'};
  const fixed=['coins','paper','paperWide','swap','red','blue','spot','line','cap','shop','drawer','drawerClose','end','photo'].includes(mode);
  const drift=fixed?0:mode==='close'?0.046*progress:index%4===0?0.05*(1-progress):index%4===1?0.045*progress:0;
  const kick=mode==='impact'?Math.exp(-t*7):mode==='brake'?Math.exp(-Math.abs(time-124.45)*5):0;
  const push=mode==='knock'?ease((t-(id===2&&at<400?1.9:0))*2)*0.05:0;
  const inset=['msg','out','wait','agree','send','write','warnings'].includes(mode);
  const offset=inset&&[1,9,17,27,29,31,44,98,101,104,114,153].includes(id)?(id===17&&at===5153?300:id===31||id===153?-160:-408):0;
  const style={...fill,transformOrigin:focus[mode]??'50% 46%',transform:'translate('+offset+'px,'+Math.sin(t*43)*kick*24+'px) scale('+((zoom[mode]??1)+drift+kick*.06+push)+')',
    filter:mode==='flash'?'saturate(.5) contrast(1.12)':mode==='eye'?'brightness(.61) saturate(.65)':undefined};
  return <AbsoluteFill style={{background:'#0c141c',overflow:'hidden',fontFamily:'Segoe UI, sans-serif'}}>
    <Html5Audio src={voice} volume={f=>corrections.some(c=>f>=c.from&&f<c.end)?0:1}/>
    {corrections.map(c=><Sequence key={c.from} from={c.from} durationInFrames={c.end-c.from} layout="none"><Html5Audio src={c.src}/></Sequence>)}
    <Html5Audio src={sound} volume={1.333521} useWebAudioApi/>
    {/* В Studio следующий рисунок декодируется заранее. У каждого плана свой
        элемент, чтобы старая картинка не попадала в новую область обрезки. */}
    {shots.slice(index,index+(isStudio?2:1)).map(([start,panel])=>
      <div key={start} style={start===at?style:{...fill,opacity:0,pointerEvents:'none'}}>
        <Panel id={panel} active={start===at}/>
      </div>)}
    {mode==='split'&&<div style={{...fill,clipPath:'polygon(53% 0,100% 0,100% 100%,44% 100%)',filter:'saturate(.48)'}}><Panel id={Number(line)}/></div>}
    {mode==='eye'&&<div style={{...fill,background:'radial-gradient(circle,transparent 35%,#08070680 43%,#050505 48%)'}}/>}
    {mode==='flash'&&<div style={{...fill,background:'linear-gradient(110deg,#225e7177,transparent 73%)'}}/>}
    {mode==='wave'&&<svg width="1920" height="1080" style={fill}>{Array.from({length:85},(_,i)=>{
      const h=4+Math.pow(Math.sin(i*7+t*3),4)*110*Math.sin(i*Math.PI/85);
      return <rect key={i} x={1120+i*8} y={785-h/2} width={4} height={h} rx={2} fill="#e7faff" opacity={.65}/>})}</svg>}
    <Props {...{t,mode}}/>
    <div style={{...fill,background:'radial-gradient(ellipse at 50% 44%,transparent 44%,rgba(6,10,18,.33))'}}/>
    <Phone {...{time,t,mode,line}}/>
    {mode==='stamp'&&<div style={{position:'absolute',bottom:140,left:135,borderLeft:'7px solid #ffc78d',padding:'8px 34px',fontSize:78,color:'white',textShadow:'0 3px 15px black'}}>{line}</div>}
  </AbsoluteFill>;
};
