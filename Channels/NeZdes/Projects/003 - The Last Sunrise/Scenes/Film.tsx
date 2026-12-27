import {AbsoluteFill, Html5Audio, Img, Sequence, useCurrentFrame, useRemotionEnvironment} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';
import {Plane} from '../../../../../Engine/Components/Scene';
import project from '../Project.json';

const shots = project.scenes.flatMap(scene => scene.shots);
const picture = (id: number): string => require('../Assets/' + String(id).padStart(3, '0') + '.png');
const voice = require('../Audio/C01/Master.mp3');
const beds: [string, number, number, number][] = [
  ['City',0,31,.94], ['Memory',18,113,.42], ['City',70,93,.7], ['Dust',114,153,.26],
  ['Heat',153,241,.22], ['City',192,216,.8], ['Wind',250,277,.92],
  ['Heat',324,432,.25], ['Wind',442,478,.89], ['City',521,551,.94],
  ['Memory',526,588,.42], ['Heat',590,672,.19], ['Radio',644,649,.7],
  ['Wind',678,707,.98], ['Heat',696,746,.28], ['Dust',751,822,.32],
  ['Wind',824,850,.96], ['Radio',864,873,.83], ['Radio',888,894,.65],
  ['Heat',922,1032,.24], ['Wind',1009,1043,.9], ['Radio',1054,1064,.84],
  ['Radio',1086,1091,.75], ['Dust',1091,1159,.29], ['Wind',1163,1180,.95],
  ['Radio',1181,1189,.94], ['Wind',1190,1223,1], ['Memory',1219,1259,.4],
  ['Radio',1273,1284,.93], ['Dust',1285,1339,.28], ['Wind',1335,1366,.98],
];
const focus: Record<number, [number,number]> = {
  1:[.66,.72], 3:[.65,.43], 8:[.32,.4], 10:[.54,.72], 11:[.74,.65],
  13:[.8,.56], 15:[.2,.43], 17:[.5,1], 21:[.48,.41], 32:[.5,.16],
  38:[.72,.35], 48:[.52,.23], 52:[.93,.92], 56:[.17,.54], 58:[.4,.75],
  59:[.55,.8], 61:[.48,.4], 63:[.79,.69], 64:[.88,.5], 72:[.76,.49],
  75:[.68,.7], 76:[.14,.91], 79:[.2,.28], 84:[.72,.56], 86:[.5,.78],
};

export function Sunrise() {
  const frame = useCurrentFrame();
  const {isStudio} = useRemotionEnvironment();
  const index = shots.filter(s => s.from <= frame).length - 1;
  const {from, image} = shots[index];
  const local = frame - from;
  const length = (shots[index+1]?.from ?? project.durationInFrames) - from;
  const phase = track(local,[0,length],[0,1]);
  const insert = shots[index-1]?.image === image;
  const base = ({17:1.24,32:1.14,52:1.24,64:1.18,76:1.29,79:1.2} as Record<number,number>)[image] ?? 1;
  const [x,y] = focus[image] ?? [.5,.47];
  const zoom = image === 86 ? track(local,[0,235],[1.09,1]) :
    (insert ? 1.28 : base) + (index%4===0 ? 1-phase : index%4===1 ? 0 : phase)*.075;
  const camera = {zoom, target:{x:1920*x,y:1080*y}, frame:{x:1920*x,y:1080*y}};
  const shade = image===17 ? track(frame,[7215,7240],[1,.32]) :
    image===54 ? track(frame,[24558,24578],[.95,.36]) : 1;
  const amber = [1,2,13,14,18,24,25,39,44,77].includes(image);
  const day = project.scenes.find(s => s.from===from && from>0);
  return <AbsoluteFill style={{background:'#080e13',overflow:'hidden'}}>
    <Html5Audio src={voice}/>
    {beds.map(([name,start,end,gain])=>{
      const duration = (end-start)*30;
      const fade = name==='Radio'?2:Math.min(90,duration/4);
      return <Sequence key={start} from={start*30} durationInFrames={duration} layout="none" name={name}>
        <Html5Audio src={require('../Audio/'+name+'.wav')}
          volume={f=>gain*track(f,[0,fade,duration-fade,duration],[0,1,1,0])}/>
      </Sequence>;
    })}
    {isStudio && shots[index+1] && <Img style={{opacity:0,position:'absolute'}} src={picture(shots[index+1].image)}/>}
    <Plane camera={camera} style={{filter:'brightness('+shade+')'}}>
      <Img key={from} src={picture(image)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
    </Plane>
    {amber && <AbsoluteFill style={{opacity:.12+phase*.23,background:'linear-gradient(120deg,transparent 30%,#ffdd8e88 74%,#fff5ce)',mixBlendMode:'screen'}}/>}
    <AbsoluteFill style={{background:'radial-gradient(ellipse at center,transparent 40%,rgba(5,9,16,.32))'}}/>
    {day && local<100 && <div style={{position:'absolute',bottom:100,left:108,font:'600 46px Segoe UI',letterSpacing:4,color:'#fff6df',borderLeft:'5px solid #e8ab57',padding:'8px 26px',textShadow:'0 2px 9px black',background:'linear-gradient(90deg,#0a1019ad,transparent)',opacity:track(local,[0,14,74,99],[0,1,1,0])}}>ДЕНЬ {day.id.slice(3)}</div>}
  </AbsoluteFill>;
}
