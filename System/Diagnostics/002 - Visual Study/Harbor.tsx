import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {Character} from '../../../Engine/Components/Character';
import {Plane,contactShadow,light} from '../../../Engine/Components/Scene';
import {blink,track} from '../../../Engine/Components/Motion';
import {Cut,Drift,matchCamera} from '../../../Engine/Components/Editing';
import {Bars,Callout,RouteMap,Timeline,TitleCard} from '../../../Engine/Components/Graphics';
import {mainCharacter} from '../../../Channels/NeZdes/Library/Characters/Main Character/Model';
import {Subscribe} from '../../../Channels/NeZdes/Library/Subscribe';

const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const ink='#081b29';
function Harbor({close=false}:{close?:boolean}) {
  const f=useCurrentFrame();
  const pan=track(f,[50,300],[-120,165],'linear');
  const raise=track(f,[116,168,222,270],[0,1,1,0]);
  const beam=track(f,[65,145,202,260],[.12,.8,.24,1]);
  const camera=matchCamera({x:960+pan,y:close?455:540},{x:960,y:540},close?1.52:1.06);
  return <AbsoluteFill style={{background:'linear-gradient(#08172d,#336177 34%,#ffad73 59%,#2c485b 60%,#051320)'}}>
    <Plane camera={camera} depth={.12}>
      <svg width={1920} height={1080}>
        {range(105).map(i=><circle key={i} cx={i*719%1920} cy={i*151%360} r={i%3*.6+.5} fill="#fff8dd" opacity={.55}/>)}
        <circle cx={1140} cy={370} r={164} fill="#fff3d3" opacity={.08}/>
        <circle cx={1140} cy={370} r={108} fill="#ffe6b9"/>
        <path fill="#496376" d="M0 513L280 385L470 480L618 447L800 546L1067 428L1290 535L1660 352L1920 468V650H0Z"/>
        <path fill="#253e52" d="M0 414L214 487L345 479L646 583L850 566L992 618L1442 505L1546 533L1920 397V650H0Z"/>
      </svg>
    </Plane>
    <Plane camera={camera} depth={.48}>
      <svg width={1920} height={1080} style={{overflow:'visible'}}>
        <path d="M-220 590L124 508L280 531L530 579L710 610L770 652H-220ZM1260 650L1420 601L1630 585L2130 480V656Z" fill={ink}/>
        <g transform="translate(415 562)">
          <path d="M-50 12L-26 -240H26L54 20Z" fill="#f3d0a6"/>
          <path d="M0 -240H26L54 20H-3Z" fill="#9a6550"/>
          <path d="M-38 -118H39L34 -166H-34Z" fill="#9e4236"/>
          <path d="M-45 -240H45V-256H-45ZM-43 -303L0 -335L43 -303Z" fill={ink}/>
          <path d="M-28 -300H28V-256H-28Z" fill="#fff1ae" stroke={ink} strokeWidth={7}/>
          <path d="M-6 -71H6V-44H-6ZM-6 -214H6V-190H-6Z" fill={ink}/>
          <path d="M0 -279L2200 -630V-15Z" opacity={beam*.38} fill="#fff4c3"/>
        </g>
        {range(155).map(i=><rect key={i} x={i*673%2260-170+15*Math.sin(f/23+i)} y={656+i*71%240}
          width={14+i%7*13} height={2+i%3} fill={i%4?'#98bfca':'#ffcea0'} opacity={.24+.14*Math.sin(i+f/14)}/>)}
        <g transform={'translate('+(1060-f*.82)+' '+(690+3*Math.sin(f/17))+')'} fill={ink}>
          <path d="M-112 -19H98L78 7H-81ZM-14 -20V-58H54V-20ZM-4 -58V-93H3V-58Z"/>
          <path d="M-7 -49H11V-37H-7ZM18 -49H36V-37H18Z" fill="#ffbe72"/>
          <path d="M0 -89L-80 -18" stroke={ink} strokeWidth={3}/>
        </g>
      </svg>
    </Plane>
    <Plane camera={camera}>
      <svg width={1920} height={1080} style={{position:'absolute',overflow:'visible'}}>
        <path d="M-400 813H2350V1300H-400Z" fill="#362f34"/>
        {range(30).map(i=><path key={i} d={'M'+(i*100-500)+' 813l'+(i-14)*55+' 450'} stroke="#171f29" strokeWidth={7}/>)}
        <path d="M-400 810H2300" stroke="#af795a" strokeWidth={8}/>
      </svg>
      <div style={contactShadow({x:1260,y:1000},420,50)}/>
      <div style={light(.79+beam*.22,1.08,.13)}>
        <Character model={mainCharacter} x={1260} y={1000} scale={.81}
          state={{direction:'quarter',blink:blink(f,104)+blink(f,235),tilt:raise*5,lean:-2*raise,
            raisedArm:true,shoulder:-43*raise,elbow:76*raise,gaze:[-1,-.2]}}/>
      </div>
    </Plane>
    <Drift count={45} speed={.7}/>
    <Plane camera={camera} depth={1.65}>
      <svg width={1920} height={1080} style={{overflow:'visible'}}>
        <path d="M-400 1030Q600 1250 1830 920T2600 910" fill="none" stroke="#09151f" strokeWidth={24}/>
        {[120,1810].map(x=><g key={x} transform={'translate('+x+' 820)'}>
          <rect width={88} height={490} rx={13} fill="#09151f"/>
          <path d="M0 52H88M0 66H88M0 80H88" stroke="#594338" strokeWidth={10}/>
        </g>)}
      </svg>
    </Plane>
  </AbsoluteFill>;
}

function Chart(){
  const cue={from:310,duration:184};
  return <AbsoluteFill style={{background:'radial-gradient(ellipse at 30% 50%,#193a49,#061523)',color:'#f4e3be',fontFamily:'Georgia'}}>
    <svg width={1920} height={1080} style={{position:'absolute'}} opacity={.11} stroke="#abcad1">
      {range(25).map(i=><path key={i} d={'M'+i*80+' 0v1080 M0 '+i*80+'h1920'}/>)}
    </svg>
    <div style={{position:'absolute',left:135,top:100,fontSize:66}}>Путь к маяку</div>
    <div style={{position:'absolute',right:140,top:138,fontSize:24,letterSpacing:5}}>УСЛОВНАЯ СХЕМА</div>
    <RouteMap {...cue} style={{left:100,top:235,width:1040}}
      land="M0 0H360L330 85L220 95L280 205L120 270L0 245ZM960 600H526L620 510L590 420L718 385L790 240L960 205ZM375 290L438 225L512 228L499 310L416 360Z"
      route={[{x:125,y:428,label:'Порт'},{x:485,y:435,label:'Пролив'},{x:760,y:154,label:'Маяк'}]}/>
    <Callout {...cue} from={342} duration={152} target={{x:155,y:139}} text="Скалы" style={{left:428,top:386}}/>
    <Bars {...cue} style={{left:1260,top:400}} values={[[ 'До пролива',4],['До маяка от пролива',6]]} unit="км"/>
    <Timeline {...cue} style={{left:150,top:896,width:1620}} items={['05:10   Выход','05:30   Пролив','06:00   Прибытие']}/>
  </AbsoluteFill>;
}

export function HarborStudy(){
  const f=useCurrentFrame();
  const pier=<AbsoluteFill style={{background:'repeating-linear-gradient(90deg,#0a1721 0px,#14232b 96px,#050e16 100px)'}}/>;
  const shore=<Cut kind="cut" at={142} before={<Harbor/>} after={<Harbor close/>}/>;
  const chart=<Cut kind="cover" at={302} frames={36} foreground={pier} before={shore} after={<Chart/>}/>;
  return <AbsoluteFill style={{background:ink,overflow:'hidden'}}>
    <Cut kind="dissolve" at={494} frames={36} before={chart} after={<Harbor/>}/>
    <TitleCard from={0} duration={92} title="Последний сигнал" kicker="СЕВЕРНАЯ БУХТА   /   05:10"/>
    <Subscribe from={179} duration={102} x={110}/>
    <TitleCard from={512} duration={84} period title="После рассвета" kicker="ГЛАВА II   /   06:00"/>
    <AbsoluteFill style={{background:ink,opacity:track(f,[584,599],[0,1])}}/>
  </AbsoluteFill>;
}
