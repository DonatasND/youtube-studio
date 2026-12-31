import {Html5Audio,Sequence} from 'remotion';
import {gainAt,speechWindows,type Cue} from '../../../../../Engine/Components/Mix';
import {timing} from '../Audio/Alignment.json';
import {frames as F,speech} from './Timeline';

const voice=require('../Audio/FilmVoice.wav');
const [wind,cloth,stepA,stepB,page,crack,tear,clouds,theatre,wings,irma,proxima,gates,home]=[
  require('../../../../../Library/Audio/Local/Weather/game-43125f03b0ddf41e.wav'),
  require('../../../../../Library/Audio/Local/Foley/game-163058a7d535896a.wav'),
  require('../../../../../Library/Audio/Local/Foley/game-1dda71833e427966.wav'),
  require('../../../../../Library/Audio/Local/Foley/game-6b17e0c479e8d91c.wav'),
  require('../../../../../Library/Audio/Local/Foley/game-96226abe4a088c1e.wav'),
  require('../../../../../Library/Audio/Local/Impacts/game-ad5fe19ccb91fe83.wav'),
  require('../../../../../Library/Audio/Local/Foley/game-6acdac738bd074d0.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-98f6bde7fe0e0e63.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-b4cba941edefa269.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-5226b9429b9dd18b.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-75dad2c444d3adb7.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-6e340a5ea30e3a4a.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-e3d7fa2cc1840565.wav'),
  require('../../../../../Library/Audio/Local/Music/wide-267ee11c85012246.wav'),
];
const lines:Cue[]=speech.map(([from,trim,duration],i)=>({
  name:'Алекс '+(i+1),bus:'speech',src:voice,from,trim,duration,gain:1,
  speech:timing.words.filter(w=>w.start*30>=trim&&w.start*30<trim+duration)
}));
const windows=speechWindows(lines,30);
const bed:Cue[]=[];
function music(name:string,src:string,from:number,to:number,gain:number,trim=0){
  bed.push({name,src,bus:'music',from,duration:to-from,gain,trim,fadeIn:62,fadeOut:86,
    duck:{floor:.72,attack:8,release:16,hold:9}});
}
// Leave negative space on the empty tent, the avalanche reveal and the lost bearing.
music('Low Clouds Over Dublin',clouds,34,452,.27,510);
music('Вопрос',clouds,468,2040,.26,944);
music('Silent Theatre',theatre,1972,4710,.31,182);
music('Upon Dragon Wings · ambient',wings,4780,8850,.23,120);
music('Irma',irma,8860,12362,.105,105);
music('У кедра',clouds,12300,15955,.235,1830);
music('The Pale Gates of Sunrise',gates,15862,18400,.155,280);
music('Proxima One',proxima,18477,23758,.079,640);
music('Потеря ориентира',irma,23755,24672,.115,1850);
music('Видимость',gates,25015,26920,.12,2300);
music('Home Far Away',home,27690,29804,.15,5130);

function air(from:number,to:number,gain:number,trim=0){
 bed.push({name:'Ветер '+from,src:wind,bus:'ambience',from,trim,duration:to-from,gain,fadeIn:from?36:6,fadeOut:39});
}
air(0,464,.42);air(447,1050,.71,158);air(1000,2010,.38,554);
air(1952,2388,.21,75);air(3650,4770,.35);air(4900,6010,.62,246);
air(6430,7455,.42);air(8670,9140,.45);air(9375,9950,.46);
air(11330,12633,.52);air(13085,14476,.43);air(14707,15271,.28);
air(18145,19388,.65);air(21323,22340,.55,520);air(22415,23388,.41);
air(23755,24672,.67,276);air(24612,25880,.93,375);air(25801,27210,.48);
air(27123,27790,.7);air(28530,29798,.29);
function fx(src:string,from:number,duration:number,gain:number){
 bed.push({name:'Акцент '+from,src,bus:'sfx',from,duration,gain,fadeOut:3});
}
for(const f of [4,88,363,1276,1630,10462,11322,18221,23708,25931])fx(cloth,f,11,f===4?.54:.28);
for(const f of [1385,2588,3439,4798,6247,7444,7559,9191,10743,15300,15897,16904,17574,19617,27712])fx(page,f,18,.22);
for(const start of [5123,5312,12350,13169,24210,25335]){
 for(let i=0;i<4;i++)fx(i%2?stepB:stepA,start+i*22,19,.21-i*.025);
}
fx(tear,1767,40,.16);fx(crack,21924,50,.13);
export function Audio(){
 return <>{[{...lines[0],name:'Алекс · монтаж V2',from:0,trim:0,duration:29807},...bed].map(c=><Sequence key={c.name} name={c.name} from={c.from} durationInFrames={c.duration} layout="none">
   <Html5Audio src={c.src} trimBefore={c.trim??0} useWebAudioApi={c.bus==='speech'}
     volume={local=>c.bus==='speech'?1.08:Math.round(128*gainAt(c,c.from+local,windows))/128}/>
 </Sequence>)}</>;
}