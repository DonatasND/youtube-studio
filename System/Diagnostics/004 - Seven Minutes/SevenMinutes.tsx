import {AbsoluteFill,Html5Audio,Img,useCurrentFrame} from 'remotion';
import {Cut,Drift} from '../../../Engine/Components/Editing';
import {Reveal,Timeline,TitleCard} from '../../../Engine/Components/Graphics';
import {track} from '../../../Engine/Components/Motion';
import {gainAt,speechWindows,type Cue} from '../../../Engine/Components/Mix';
import {Soundtrack} from '../../../Engine/Components/Soundtrack';
import {Subscribe} from '../../../Channels/NeZdes/Library/Subscribe';
import {timing} from '../../../Channels/NeZdes/Projects/002 - The Message From Someone Who Does Not Exist Yet/Audio/Alignment.json';

const bedroom=require('../../../Channels/NeZdes/Projects/002 - The Message From Someone Who Does Not Exist Yet/Assets/1.png');
const hall=require('../../../Channels/NeZdes/Projects/002 - The Message From Someone Who Does Not Exist Yet/Assets/43.png');
const details=require('../../../Channels/NeZdes/Projects/002 - The Message From Someone Who Does Not Exist Yet/Assets/24.png');
const voice=require('../../../Channels/NeZdes/Projects/002 - The Message From Someone Who Does Not Exist Yet/Audio/Narration.mp3');
const room=require('../../../Channels/NeZdes/Projects/002 - The Message From Someone Who Does Not Exist Yet/Audio/Atmosphere.mp3');
const rain=require('../../../Channels/NeZdes/Projects/000 - Pilot/Audio/Mist.wav');

const start=112, answer=890;
export const lengthFrames=1020;
const cues:Cue[]=[
  {name:'Дождь за стеклом',bus:'ambience',src:rain,trim:30,from:0,duration:412,gain:.68,fadeIn:24,fadeOut:98},
  {name:'Предупреждение',bus:'speech',src:voice,speech:timing.words,from:start,duration:734,gain:.88,fadeOut:5},
  {name:'За дверью',bus:'speech',src:voice,speech:timing.words,from:answer,trim:735,duration:57,gain:.88,fadeIn:4,fadeOut:7},
  {name:'Сообщения и стук',bus:'sfx',src:room,from:start,duration:794,gain:1,fadeOut:70},
];
// The original ambient score in the coda peaks around -38 dBFS.
// Apply input trim with Web Audio, leaving the mix envelope in 0..1.
const music:Cue={name:'Эхо',src:room,bus:'music',from:0,trim:1485*30,duration:lengthFrames,
  gain:1,fadeIn:28,fadeOut:60,duck:{floor:.47,attack:9,hold:4,release:16},
  automate:f=>track(f,[411,459,503,798,844,929,958],[1,.27,1,1,0,0,1])};
const windows=speechWindows(cues,30);

function Panel({src,index,zoom=1,x=50,y=50}:{src:string;index:number;zoom?:number;x?:number;y?:number}) {
  return <AbsoluteFill style={{overflow:'hidden',transformOrigin:x+'% '+y+'%',transform:'scale('+zoom+')'}}>
    <Img src={src} style={{position:'absolute',width:'204%',height:'204%',
      left:index%2?'-103%':'-1%',top:index>=2?'-103%':'-1%'}}/>
  </AbsoluteFill>;
}

function Message({second=false}:{second?:boolean}) {
  const from=start+(second?402:42);
  const t=useCurrentFrame()-from;
  const slide=track(t,[0,13,24],[55,-3,0]);
  return <Reveal from={from} duration={second?154:195} edge={9} style={{
    top:165,right:88,width:650,transform:'translateY('+slide+'px)',borderRadius:42,
    padding:'40px 46px 48px',background:'linear-gradient(130deg,#112838fa,#07131efd)',
    border:'2px solid #b1e4ff55',boxShadow:'0 26px 80px #02081599'}}>
    <div style={{display:'flex',justifyContent:'space-between',color:'#9bcbdc',fontSize:30,letterSpacing:3}}>
      <span>НЕИЗВЕСТНЫЙ</span><span>{second?'03:07':'03:00'}</span>
    </div>
    <div style={{marginTop:34,fontSize:61,lineHeight:1.17,fontWeight:600}}>
      {second?<>Теперь главное —<br/>не отвечай <span style={{color:'#ffc182'}}>себе.</span></>:
        <>Не открывай дверь через <span style={{color:'#ffc182'}}>семь минут.</span></>}
    </div>
  </Reveal>;
}

function Night() {
  const f=useCurrentFrame(), t=f-start;
  const hit=[352,361,373].reduce((v,k)=>v+track(t-k,[-1,0,5],[0,1,0]),0);
  const glow=track(t,[32,43,65,215,266,396,403,428,540],[0,.6,.25,.25,0,0,.8,.32,.16]);
  if(t<258 || (t>=401 && t<559)) return <>
    <AbsoluteFill style={{transform:'translateX(-'+track(t,[15,67,235,265,400,550],[0,370,370,0,370,320])+'px)'}}>
      <Panel src={bedroom} index={0} zoom={1.05+track(t,[0,259,400,559],[0,.07,.09,.18])} x={65} y={56}/>
      {/* Feather the moving shoulder into the still wall and collar. */}
      <AbsoluteFill style={{maskImage:'radial-gradient(ellipse 28% 27% at 30% 71%,black 48%,transparent)',
        transform:'translateY('+(-5*Math.sin(t/19))+'px)'}}>
        <Panel src={bedroom} index={0} zoom={1.05+track(t,[0,259,400,559],[0,.07,.09,.18])} x={65} y={56}/>
      </AbsoluteFill>
      <AbsoluteFill style={{opacity:glow,mixBlendMode:'screen',background:'radial-gradient(ellipse at 69% 62%,#80d6ff,transparent 31%)'}}/>
    </AbsoluteFill>
    <AbsoluteFill style={{background:'linear-gradient(90deg,transparent 45%,#04111bf5 80%)'}}/>
    <Message second={t>=401}/>
  </>;
  if(t<401) return <>
    <AbsoluteFill style={{transform:'translateX('+hit*5+'px)'}}>
      <Panel src={hall} index={0} zoom={track(t,[258,351,400],[1.03,1.19,1.22])} x={55}/>
      <AbsoluteFill style={{background:'linear-gradient(0deg,#040c18e6,transparent 49%)'}}/>
    </AbsoluteFill>
    <Timeline from={start+258} duration={139} items={['03:00   Сообщение','+ 7 минут','03:07   Стук']}
      style={{left:310,top:845,width:1300,fontSize:42,fontWeight:600}}/>
  </>;
  if(t<650) return <Panel src={hall} index={1} zoom={track(t,[559,650],[1,1.14])} y={68}/>;
  if(t<734) return <Panel src={details} index={0} zoom={track(t,[650,734],[1.04,1.2])} x={56}/>;
  return <Panel src={bedroom} index={2} zoom={track(t,[734,787,880],[1,1.09,1.12])} y={34}/>;
}

export function SevenMinutes() {
  const f=useCurrentFrame(), t=f-start;
  const shadow=track(t,[559,604,648],[-730,555,635]);
  return <AbsoluteFill style={{background:'#030912',overflow:'hidden'}}>
    <Soundtrack cues={cues}/>
    <Html5Audio src={room} trimBefore={music.trim} useWebAudioApi
      // Limit distinct levels in Remotion's nested FFmpeg volume expression.
      volume={frame=>7*Math.round(64*gainAt(music,frame,windows))/64}/>
    <Cut at={start} kind="dissolve" frames={28}
      before={<Panel src={hall} index={3} zoom={track(f,[0,128],[1,1.13])}/>}
      after={<Night/>}/>
    {t>=559 && t<650 && <AbsoluteFill style={{left:shadow,width:720,top:'68%',height:'45%',
      background:'linear-gradient(90deg,transparent,#100907ed 20% 36%,transparent 50%,#100907ed 64% 80%,transparent)',
      maskImage:'linear-gradient(transparent,black 12%,black 29%,transparent)',
      transform:'perspective(700px) rotateX(36deg)',transformOrigin:'50% 10%',
      filter:'blur(11px)',mixBlendMode:'multiply'}}/>}
    <AbsoluteFill style={{background:'radial-gradient(ellipse at center,transparent 42%,#02071088 100%)'}}/>
    {t>=258 && t<401 && <Drift count={32} speed={.3}/>}
    <TitleCard from={5} duration={102} edge={22} title="Семь минут" kicker="03:00   /   НОЧЬ"/>
    <Subscribe from={485} duration={109} x={92} y={872}/>
    <AbsoluteFill style={{background:'#02070b',opacity:track(f,[0,23,954,1008],[1,0,0,1])}}/>
  </AbsoluteFill>;
}
