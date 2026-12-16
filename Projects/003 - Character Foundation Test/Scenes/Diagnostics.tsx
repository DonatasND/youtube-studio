import {AbsoluteFill, interpolate, useCurrentFrame, Easing} from 'remotion';
import {Character} from '../../../Engine/Components/Character';
import {mainCharacter} from '../../../Library/Characters/Main Character/Model';
import type {Expression} from '../../../Library/Characters/Main Character/Head';

const chapters = [
  [0,'Ракурсы'], [90,'Прозрачность'], [180,'Взгляд'], [250,'Моргание'],
  [300,'Мимика'], [480,'Наклон головы'], [540,'Движение руки'], [630,'Совместное движение'],
] as const;
const expressions: Expression[] = ['Neutral','Interest','Happiness','Concern','Fear','Surprise'];
const labels = ['Покой','Интерес','Радость','Беспокойство','Страх','Удивление'];
const directions = ['front','quarter','profile','back'] as const;
const names = ['Анфас','Три четверти','Профиль','Со спины'];
const backgrounds = ['#fcfcfa','#11141b','#1369ec','repeating-conic-gradient(#aab1ba 0 25%, #f2f4f6 0 50%) 0 0 / 48px 48px'];

export function Diagnostics() {
  const f = useCurrentFrame();
  const chapter = chapters.filter(([start])=>start<=f).length-1;
  const curve = (frames: number[], values: number[]) => interpolate(f, frames, values, {
    extrapolateLeft:'clamp', extrapolateRight:'clamp', easing:Easing.inOut(Easing.sin),
  });
  const grid = f < 180;
  const offset = Math.floor(Math.max(f-90,0)*4/90);
  const combined = f>=630;
  const portrait = f < 540;
  const index = Math.floor((f-300)/30);
  const expression = expressions[index] ?? (combined ? 'Happiness' : 'Neutral');
  const intensity = combined ? curve([635,673,701,719],[0,1,1,.45])
    : f>=300 && f<480 ? interpolate(f%30,[0,8,21,30],[0,1,1,0],{easing:Easing.inOut(Easing.sin)}) : 0;
  const blink = Math.max(...[259,285,470,591,652].map(at=>curve([at-3,at,at+1,at+5],[0,1,1,0])));
  const x = curve([182,192,204,213,225,237,247,635,645,675,702],[0,-1,-1,1,1,.45,0,0,-.8,.85,0]);
  const y = curve([211,215,223,236,245,640,675,706],[0,-.45,-.45,1,0,0,-.55,0]);
  const tilt = curve([480,497,523,539,637,673,716],[0,-6,6,0,0,-5,2]);
  const lean = curve([540,568,605,627,650,690,719],[0,2,2,0,-1,2.2,0]);
  const shoulder = curve([542,563,588,604,628,638,670,700,719],[0,-24,-29,-18,0,0,-32,-26,0]);
  const elbow = curve([548,569,584,600,612,629,643,670,681,692,702,719],[0,35,97,77,91,0,0,99,83,104,89,0]);
  const scale = portrait ? 5 : 1.53;
  return <AbsoluteFill style={{background:'#e7e6e1',fontFamily:'Arial',color:'#172632'}}>
    <div style={{position:'absolute',inset:'0 0 auto',height:112,display:'flex',alignItems:'center',
      background:'#142632',color:'white',padding:'0 68px',gap:32}}>
      <span style={{color:'#80dec6',fontSize:32,fontWeight:700}}>0{chapter+1} / 08</span>
      <strong style={{fontSize:46}}>{chapters[chapter][1]}</strong>
      <span style={{marginLeft:'auto',fontSize:25,letterSpacing:3}}>CHARACTER FOUNDATION　 /　 {String(f).padStart(3,'0')}</span>
    </div>
    <AbsoluteFill style={{top:112,height:968,overflow:'hidden'}}>
      {grid ? directions.map((direction,i)=><div key={direction}>
        <div style={{position:'absolute',left:i*480,width:480,height:968,background:chapter===1?backgrounds[(i+offset)%4]:i%2?'#deded8':'#e9e9e5'}}/>
        <Character model={mainCharacter} x={240+i*480} y={871} scale={.83} state={{direction}}/>
        <div style={{position:'absolute',left:i*480,width:480,top:893,textAlign:'center',fontSize:31,
          color:chapter===1&&[1,2].includes((i+offset)%4)?'white':'#152532'}}>{names[i]}</div>
      </div>) : <>
        <Character model={mainCharacter} x={portrait?1130:1030} y={scale*1013+45} scale={scale}
          state={{direction:'quarter',expression,intensity,blink,gaze:[x,y],tilt,lean,shoulder,elbow}}/>
        <div style={{position:'absolute',left:85,top:260}}>
          <div style={{fontSize:23,letterSpacing:4,fontWeight:700,color:'#326e67'}}>ТРИ ЧЕТВЕРТИ</div>
          <div style={{fontSize:54,fontWeight:700,margin:'18px 0 38px'}}>{labels[index] ?? (combined?'Жест':chapters[chapter][1])}</div>
          {Object.entries(portrait ? {'Взгляд X':x,'Взгляд Y':y,'Веки':blink,'Мимика':intensity,'Наклон':tilt}
            : {'Корпус':lean,'Плечо':shoulder,'Локоть':elbow,'Наклон':tilt}).map(([key,v])=>
            <div key={key} style={{width:345,borderTop:'2px solid #c7cbc7',padding:'12px 0',fontSize:28}}>
              {key}<span style={{float:'right',fontVariantNumeric:'tabular-nums'}}>{v.toFixed(2)}</span>
            </div>)}
        </div>
      </>}
    </AbsoluteFill>
    <div style={{position:'absolute',top:106,height:6,background:'#80dec6',width:1920*(f+1)/720}}/>
  </AbsoluteFill>;
}
