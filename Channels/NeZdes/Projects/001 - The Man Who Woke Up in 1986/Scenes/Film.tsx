import {AbsoluteFill, Html5Audio, Img, useCurrentFrame} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';
import {Paper} from './Paper';
import project from '../Project.json';
import {Awake} from './Awake';
import {Evidence} from './Evidence';
import {Warning} from './Warning';
import {Drawing} from './Drawing';
import {Vigil} from './Vigil';
import {Flash} from './Flash';
import {Plea} from './Plea';
import {Farewell} from './Farewell';
import {Evacuation} from './Evacuation';
import {Return} from './Return';
import {Interview} from './Interview';
import {Thanks} from './Thanks';

const art = {
  Morning:require('../Assets/Morning.png'),
  Details:require('../Assets/Details.png'),
  City:require('../Assets/City.png'),
  Warning:require('../Assets/Warning.png'),
  Bench:require('../Assets/Bench.png'),
  Night:require('../Assets/Night.png'),
  Station:require('../Assets/Station.png'),
  Departure:require('../Assets/Departure.png'),
  Return:require('../Assets/Return.png'),
  Memory:require('../Assets/Memory.png'),
  Choice:require('../Assets/Choice.png'),
  Door:require('../Assets/Door.png'),
  Farewell:require('../Assets/Farewell.png'),
};
type View = `${keyof typeof art}${0|1|2|3}`;
type Effect = 'calendar'|'passport'|'sign'|'news'|'archive'|'drawing'|'date26'|'date27'|
  'fire'|'siren'|'faint'|'black'|'wake'|'fiction'|'folded'|'aged'|'reverse'|'thanks';
export type Shot = [frame:number, view:View, zoom:number, effect?:Effect];
const scenes:Record<string,Shot[]>={Awake, Evidence, Warning, Drawing, Vigil, Flash, Plea, Farewell, Evacuation, Return, Interview, Thanks};
const shots=project.scenes.flatMap(({id})=>scenes[id]);

// Обрезка по центру четверти с запасом на швы листов.
function Plate({view}:{view:View}){
  const n=Number(view.slice(-1));
  return <AbsoluteFill style={{overflow:'hidden'}}>
    <Img src={art[view.slice(0,-1) as keyof typeof art]}
      style={{position:'absolute',width:'204%',height:'204%',left:n%2?'-103%':'-1%',top:n>=2?'-103%':'-1%'}}/>
  </AbsoluteFill>;
}

function Insert({effect,t}:{effect?:Effect;t:number}){
  if(effect==='sign')return <div style={{position:'absolute',left:0,top:263,width:'100%',textAlign:'center',
    font:'bold 118px Arial',letterSpacing:41,color:'#883c24',textShadow:'2px 6px 4px #39231882'}}>ПРИПЯТЬ</div>;
  if(effect==='passport')return <AbsoluteFill style={{background:'#160b0499',alignItems:'center',justifyContent:'center'}}>
    <div style={{width:700,height:866,position:'relative',overflow:'hidden',border:'23px solid #ecdaae',
      boxShadow:'0 0 0 52px #c4b897,0 27px 60px 62px #1f100b99',transform:'rotate(4deg)'}}>
      <div style={{position:'absolute',width:1540,height:866,left:-420}}><Plate view="Memory0"/></div>
    </div>
  </AbsoluteFill>;
  if(effect==='calendar')return <AbsoluteFill style={{background:'#130c0899',alignItems:'center',justifyContent:'center'}}>
    <div style={{textAlign:'center',width:660,background:'linear-gradient(115deg,#ddc096,#fff1ce,#d8bb8d)',
      transform:`rotate(-3deg) scale(${.97+t*.07})`,boxShadow:'0 12px #967856,0 20px #61482e,0 32px 80px #150c07',fontFamily:'Georgia',color:'#3c2420'}}>
      <div style={{padding:24,background:'#7f3024',color:'#f9e1b5',fontSize:75,letterSpacing:18}}>1986</div>
      <div style={{font:'bold 390px/1.1 Georgia'}}>25</div>
      <div style={{fontSize:80,letterSpacing:12}}>АПРЕЛЯ</div>
      <div style={{fontSize:44,padding:34,letterSpacing:10}}>ПЯТНИЦА</div>
    </div>
  </AbsoluteFill>;
  if(effect==='news')return <AbsoluteFill style={{alignItems:'center',justifyContent:'center',background:'#24160a70'}}>
    <div style={{background:'#ded2b9',padding:48,boxShadow:'0 32px 80px #1b0e06cb',transform:'rotate(-3deg)',color:'#2d2821'}}>
      <div style={{borderBlock:'6px double',font:'bold 85px Georgia',padding:22}}>ПЯТНИЦА, 25 АПРЕЛЯ 1986 ГОДА</div>
    </div>
  </AbsoluteFill>;
  if(effect==='date26'||effect==='date27'||effect==='fiction'){
    return <AbsoluteFill style={{background:'linear-gradient(transparent 62%, #09121ad9)',justifyContent:'flex-end',
      padding:'0 0 95px 125px',font:'54px Georgia',color:'#fff1d2',letterSpacing:2}}>
      {effect==='fiction'?'Художественная реконструкция · вымышленное интервью':effect==='date26'?'26 апреля 1986':'27 апреля 1986'}
    </AbsoluteFill>;
  }
  if(effect==='drawing'||effect==='folded'||effect==='aged'||effect==='reverse'||effect==='thanks')
    return <Paper kind={effect} progress={t}/>;
  return null;
}

export function Waking(){
  const f=useCurrentFrame();
  let i=0;
  while(i+1<shots.length && shots[i+1][0]<=f)i++;
  const [start,view,z,effect]=shots[i];
  const end=shots[i+1]?.[0]??project.durationInFrames;
  const t=track(f,[start,end],[0,1]);
  const zoom=z<1?1+(1-z)*(1-t):1+(z-1)*t;
  const fade=effect==='black'?0:effect==='faint'?1-track(f,[10660,10722],[0,1]):
    effect==='wake'?track(f,[start,start+18],[0,1]):1-track(f,[13801,13828],[0,1]);
  const flash=effect==='fire'?track(f-start,[0,2,16,24,26,50],[0,.44,.03,.03,.24,0]):
    effect==='siren' ? .14*Math.pow(Math.sin(f*.19),6):0;
  return <AbsoluteFill style={{background:'#080a10'}}>
    <Html5Audio src={require('../Audio/Narration.mp3')}/>
    <Html5Audio src={require('../Audio/Three.wav')}/>
    <AbsoluteFill style={{opacity:fade,overflow:'hidden'}}>
      <AbsoluteFill style={{transform:`scale(${zoom})`,filter:effect==='archive'?'saturate(.27) contrast(1.05)':
        effect==='faint'?`blur(${22*t}px)`:undefined}}>
        <Plate view={view}/>
        <Insert effect={effect} t={t}/>
      </AbsoluteFill>
      {flash>0&&<AbsoluteFill style={{background:effect==='fire'?'#ffbf6a':'#76baff',opacity:flash}}/>}
      <AbsoluteFill style={{background:'radial-gradient(ellipse at center,transparent 46%,#0a0a1a48 100%)'}}/>
    </AbsoluteFill>
  </AbsoluteFill>;
}
