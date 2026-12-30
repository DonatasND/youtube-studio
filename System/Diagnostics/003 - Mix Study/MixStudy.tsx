import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {Soundtrack} from '../../../Engine/Components/Soundtrack';
import {gainAt,speechWindows,type Cue} from '../../../Engine/Components/Mix';

const src=require('./Signals.wav');
const voice={src,bus:'speech',duration:60,gain:.7,fadeIn:3,fadeOut:3,
  speech:[{start:12,end:16}]} as const;
const cues:Cue[]=[
  {src,name:'Музыка · 220 Гц',bus:'music',from:0,duration:330,gain:.7,fadeIn:15,fadeOut:20,
    duck:{attack:12,release:18,hold:3,floor:.25}},
  {...voice,name:'Речь · 640 Гц',from:60,trim:360},
  {...voice,name:'Речь после паузы',from:210,trim:420},
  {src,name:'Фон A',bus:'ambience',trim:480,from:0,duration:196,fadeIn:15,fadeOut:60,gain:.65},
  {src,name:'Фон Б',bus:'ambience',trim:690,from:135,duration:180,fadeIn:60,fadeOut:20,gain:.85},
  {src,name:'Акцент',bus:'sfx',trim:870,from:165,duration:30,gain:.7,fadeOut:8},
];
const windows=speechWindows(cues,30);
export function MixStudy(){
  const f=useCurrentFrame();
  return <AbsoluteFill style={{background:'#0a1d29',color:'#fff8df',padding:'110px 170px',fontFamily:'Segoe UI'}}>
    <div style={{fontSize:32,letterSpacing:5,color:'#90cccc'}}>СИНТЕТИЧЕСКИЕ СИГНАЛЫ  /  {(f/30).toFixed(1)} С</div>
    <h1 style={{fontSize:68}}>{f>=330?'Тишина':f<165?'Сцена A':'Сцена Б'}</h1>
    {cues.map(c=>{
      const gain=gainAt(c,f,windows);
      return <div key={c.name} style={{display:'grid',gridTemplateColumns:'510px 1fr 150px',alignItems:'center',fontSize:38,height:90}}>
        {c.name}<div style={{height:18,background:'#ffffff14'}}>
          <div style={{width:gain*100+'%',height:'100%',background:c.bus==='music'?'#ffbf72':'#71d7cd'}}/>
        </div><span style={{textAlign:'right'}}>{gain.toFixed(3)}</span>
      </div>;
    })}
    <Soundtrack cues={cues}/>
  </AbsoluteFill>;
}
