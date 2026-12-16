import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Character} from '../../../Engine/Components/Character';
import {blink, track} from '../../../Engine/Components/Motion';
import {armAnchors, mainCharacter, type Quarter} from '../../../Library/Characters/Main Character/Model';
import {contact, Interaction, release} from './Interaction';
import {Road} from './Road';

const chapters = [
  [0,'Удивление'],[120,'Локтевой сустав'],[270,'Иерархия движений'],[360,'Реакция'],
  [450,'Захват карточки'],[630,'Траектория · модель 2D'],[810,'Совместное движение'],[990,'Контроль события'],
] as const;

export function reaction(t:number):Quarter {
  return {
    direction:'quarter', gaze:[track(t,[3,10,57,68],[0,1,1,0],'out'),-.2],
    blink:blink(t,61), tilt:track(t,[9,28,54,78],[0,-5,-5,0]),
    expression:'Surprise',intensity:track(t,[14,30,46,74],[0,.92,.92,0]),
    lean:track(t,[19,39,62,85],[0,2.4,2.4,0]),
    shoulder:track(t,[26,49,86],[0,-13,0]),elbow:track(t,[30,54,89],[0,46,0]),
  };
}

function panel(ch:number,t:number) {
  const scale=track(t,[0,45,89],[1.3,1.52,1.3]);
  const root={x:track(t,[0,45,89],[870,1120,870]),y:scale*1013+36,scale};
  const elbow=track(t,[0,60,78,138],[0,114,114,0]);
  const shoulder=track(t,[0,60,78,135,149],[0,0,-29,-12,0]);
  const intensity=track(t,[0,15,28,43,56,71,91,115],[0,.3,.3,.65,.65,1,1,0]);
  const pose:Quarter=ch===0 ? {direction:'quarter',intensity,expression:'Surprise',
    gaze:[track(t,[26,40,89,109],[0,.56,.56,0]),0],blink:blink(t,99)}
    : ch===1 ? {direction:'quarter',elbow,shoulder}
    : ch===2 ? {direction:'quarter',lean:track(t,[0,48,89],[0,-3,0]),tilt:track(t,[9,55,89],[0,6,0]),
        shoulder:track(t,[8,36,82],[0,-32,0]),elbow:track(t,[15,51,89],[0,96,0])}
    : reaction(t);
  const anchors=armAnchors(root,pose);
  const position=ch===0 ? {x:1160,y:5110,scale:5}
    : ch===1 ? {x:1280,y:2490,scale:3.18}
    : ch===2 ? root : {x:1060,y:1555,scale:1.47};
  const status = ch===0 ? ['Интенсивность',Math.round(intensity*100)+' %'] :
    ch===1 ? ['Сгибание',elbow.toFixed(1)+'°','Плечо   '+shoulder.toFixed(1)+'°'] :
    ch===2 ? ['Опорные точки','× '+scale.toFixed(2),'Корпус · плечо · локоть · кисть'] :
    ['Порядок реакции',['Взгляд','Голова','Мимика','Корпус','Рука','Возврат'][[9,14,19,26,58].filter(n=>t>=n).length]];
  return <>
    <Character model={mainCharacter} {...position} state={pose}/>
    {ch===2 && <svg width={1920} height={970} style={{position:'absolute',opacity:track(t,[0,10,80,89],[0,.88,.88,0],'linear')}}>
      <polyline points={Object.values(anchors).map(p=>p.x+','+p.y).join(' ')} stroke="white" fill="none" strokeWidth="3"/>
      {Object.entries(anchors).map(([id,p])=><circle key={id} cx={p.x} cy={p.y} r={8*scale} fill="#14675c" stroke="white" strokeWidth="3"/>)}
    </svg>}
    <div style={{position:'absolute',top:318,left:76,fontSize:30,color:'#285957'}}>
      {status[0]}<div style={{fontWeight:700,fontSize:60,color:'#152632',margin:'12px 0 22px'}}>{status[1]}</div>{status[2]}
    </div>
  </>;
}

export function MotionDiagnostics(){
  const f=useCurrentFrame();
  const ch=chapters.filter(([start])=>f>=start).length-1;
  const [start,title]=chapters[ch],t=f-start;
  const phase=['Подготовка','Подвод руки','Контакт','Перенос','Возврат','Отпускание','Завершение'][
    [10,contact,55,101,release,135].filter(n=>t>=n).length];
  return <AbsoluteFill style={{background:'#e7e6e1',fontFamily:'Arial',color:'#142632'}}>
    <div style={{height:112,display:'flex',alignItems:'center',padding:'0 68px',gap:32,background:'#142632',color:'white'}}>
      <strong style={{fontSize:32,color:'#80dec6'}}>0{ch+1} / 08</strong>
      <strong style={{fontSize:46}}>{title}</strong>
      <span style={{marginLeft:'auto',fontSize:25,letterSpacing:3}}>MOTION FOUNDATION　 /　 {String(f).padStart(4,'0')}</span>
    </div>
    <AbsoluteFill style={{top:112,height:968,overflow:'hidden'}}>
      {ch<4 ? panel(ch,t) : ch===5 ? <Road frame={t}/> : <>
        <AbsoluteFill style={ch===7 ? {transformOrigin:"1120px 550px",transform:"scale(1.7)"} : {}}><Interaction t={t} react={ch===6}/></AbsoluteFill>
        <div style={{position:'absolute',top:284,left:80,fontSize:30,color:'#2a635d'}}>
          {ch===7?'Событие · кадр '+(start+contact):ch===6?'Взгляд · мимика · жест':'Карточка A / 07'}
          <div style={{fontSize:52,fontWeight:700,margin:'18px 0 32px',color:'#142632'}}>{phase}</div>
          {ch===7 && <>
            <div style={{width:288,height:7,background:'#b6c4bf',position:'relative'}}>
              <div style={{position:'absolute',left:contact*3.2,width:4,height:41,top:-17,background:'#ae5420'}}/>
              <div style={{position:'absolute',left:t*3.2-9,top:-6,width:19,height:19,borderRadius:12,background:'#12655c'}}/>
            </div>
            <div style={{marginTop:30}}>Δ {t-contact} кадр.</div>
          </>}
        </div>
      </>}
    </AbsoluteFill>
    <div style={{position:'absolute',top:106,height:6,background:'#80dec6',width:1920*(f+1)/1080}}/>
  </AbsoluteFill>;
}
