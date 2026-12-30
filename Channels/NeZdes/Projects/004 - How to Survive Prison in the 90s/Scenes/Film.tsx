import {AbsoluteFill, Html5Audio, Img, Sequence, useCurrentFrame, useRemotionEnvironment} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';
import {Plane} from '../../../../../Engine/Components/Scene';
import project from '../Project.json';
import {ChapterTitle, FactCard, facts} from './Overlays';

const pictures = project.scenes.flatMap(({shots}) => shots);
const fps = project.fps;
const frameFor = (seconds: number) => Math.round(seconds * fps);
const imageUrl = (image: string): string => require('../Assets/' + image + '.png');
const narration = require('../Audio/Narration.mp3');
const score = require('../Audio/Score.wav');
const atmosphere = require('../Audio/Atmosphere.wav');
const foley = require('../Audio/Foley.wav');

type Cue = [at: number, duration: number, offset: number, gain: number];
const events = require('../Audio/Events.wav');
const rooms = require('../Audio/Rooms.wav');
const scoreCues: Cue[] = [
  [0,74,0,.30],[178,31,14,.264],[347,42,30,.228],[838,34,3,.264],
  [1000,36,34,.204],[1158,33,56,.24],[1415,35,41,.204],[1669,45,28,.264],
  [1792,42,52,.252],[1973,86,2,.288],[2143,89,8,.276],
];
const atmosphereCues: Cue[] = [
  ...[0,54,79,154,227,337,430,594,730,1248,1686,2050,2070,2159].map((t):Cue=>[t,14,1,.068]),
  ...[195,293,507,1281,1732,2186,2215].map((t):Cue=>[t,13,18,.064]),
  ...[811,846,905,957,1008,1179,1317,1388,1439,1520,1644,1822,1891,1942].map((t):Cue=>[t,14,35,.058]),
  ...[696,1490,1580,1707,2037,2107,2174].map((t):Cue=>[t,15,54,.061]),
];
const impacts = require('../Audio/Impacts.wav');
// Separate two-second slots. Lead the stressed word by the attack of each sound.
const impactCues: Cue[] = [
  [9431/fps, .9, 0, .85], [14946/fps, 2, 2, .86],
  [55452/fps, .8, 4, .8], [55611/fps, .8, 6, .88], [55721/fps, 1.1, 8, .77],
];
const roomCues: Cue[] = [
  [284,9,10,.042],[312,8,11,.034],[804,9,30,.08],[867,9,30,.071],
  [1090,9,50,.09],[1159,9,50,.07],[1260,9,40,.08],[1500,9,60,.066],
  [1560,9,50,.067],[1669,7,80,.042],[1696,9,60,.07],[1886,9,30,.08],
  [2003,8,40,.05],[2032,9,60,.068],[2185,8,60,.08],[2194,5,0,.045],
];
const eventCues: Cue[] = [
  ...project.scenes.slice(1).map(({from}):Cue=>[from/fps,2.9,0,.24]),
  [79,3,8,.12],[598,3,24,.12],[906,3,28,.16],
  [35150/fps,3.5,4,.26],[1436,3,32,.17],[1705,3,44,.14],
  [1886,3,48,.14],[2136,3,16,.13],[2218,3,8,.083],[2227,3,52,.09],
];
const foleyCues: Cue[] = [[0,2.8,1.85,.19],[56,2.6,9.85,.2],[438,3,18.9,.16],
  [1346,3,18.9,.17],[2067,2.8,1.85,.17],[2119,4.7,14.2,.21]];

function cueSequences(src: string, cues: Cue[], edgeSeconds: number, label: string) {
  return cues.map(([at, seconds, offset, gain]) => {
    const duration = Math.min(frameFor(seconds), project.durationInFrames - frameFor(at));
    const edge = Math.min(frameFor(edgeSeconds), Math.floor(duration / 3));
    return (
      <Sequence key={at} from={frameFor(at)} durationInFrames={duration} layout="none" name={label}>
        <Html5Audio src={src} trimBefore={frameFor(offset)}
          volume={f => gain * track(f, [0, edge, duration - edge - 1, duration - 1], [0, 1, 1, 0])} />
      </Sequence>
    );
  });
}

export function Soundtrack() {
  return (
    <>
      {project.scenes.map(({id,from,durationInFrames},i) => {
        const gap = i ? 108 : 0;
        return <Sequence key={id} from={from+gap} durationInFrames={durationInFrames-gap} layout="none" name={id}>
          <Html5Audio src={narration} trimBefore={from+gap-i*108} />
        </Sequence>;
      })}
      {cueSequences(impacts, impactCues, .03, 'Синхронные шумы')}
      {cueSequences(events, eventCues, .09, 'Акценты')}
      {cueSequences(rooms, roomCues, .7, 'Помещения')}
      {cueSequences(score, scoreCues, 3.7, 'Музыка')}
      {cueSequences(atmosphere, atmosphereCues, 1.0, 'Атмосфера')}
      {cueSequences(foley, foleyCues, .15, 'Шумы')}
    </>
  );
}

function Letter() {
  // Short pen strokes suggest cursive without inventing a quotation.
  const line = (row: number, count: number) => {
    let d = 'M 77 '+(32+row*24);
    for (let i=0;i<count;i++) {
      const seed = (i+1)*(row+3);
      const height = 5 + 3*Math.sin(seed*2.35);
      d += seed%17<2 ? ' m 9 0' :
        ' q 5 '+(-height)+' 3 0 t 4 -2 l 2 2';
      if (seed%11===3) d+=' q 7 -19 2 -7 l -2 7';
    }
    return d;
  };
  return <svg viewBox="0 0 640 360" style={{position:'absolute',inset:0}}
    fill="none" stroke="#293552" strokeWidth=".95" opacity={.84} strokeLinecap="round">
    {[49,51,43,48,50,45,51,48,35].map((n,i)=>
      <path key={i} d={line(i,n)} transform={'rotate('+(.45*Math.sin(i*4))+' 320 150)'} />)}
    <path d="M336 221l65 4 -66 -2 64 -4 -61 7 M340 215q8 -16 4 -4t6 0l5 -6 -2 9q7 -10 6 -2t5 -2q6 -10 5 1t5 0l6 -9 -3 11q9 -10 8 -1t10 -2" />
  </svg>;
}

export function PrisonNineties() {
  const frame = useCurrentFrame();
  const {isStudio} = useRemotionEnvironment();
  const upcoming = pictures.findIndex(({from}) => from > frame);
  const i = upcoming < 0 ? pictures.length - 1 : upcoming - 1;
  const shot = pictures[i];
  const next = pictures[i + 1];
  const length = (next?.from ?? project.durationInFrames) - shot.from;
  const {zoom: base, x, y} = shot;
  const still = project.scenes.some(s => s.from === shot.from && s.title) ||
    ['V2-193','V2-193a','V2-194','V2-265'].includes(shot.image) || length < 100;
  const drift = still ? 0 : Math.min(.038,length*.00012);
  const zoom = base * track(frame - shot.from, [0, length], i%3===1 ? [1+drift,1] : [1,1+drift]);
  const focus = {x: x * project.width, y: y * project.height};
  return (
    <AbsoluteFill style={{backgroundColor: '#111311', overflow: 'hidden'}}>
      <Soundtrack />
      <Plane camera={{zoom, target:focus, frame:focus}}>
        <Img key={shot.from} src={imageUrl(shot.image)}
          style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        {shot.image === 'V2-126' && <Letter />}
      </Plane>
      {isStudio && next && <Img src={imageUrl(next.image)}
        style={{position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none'}} />}
      {project.facts.map(({key, from, durationInFrames}) => {
        // The legal basis precedes the spoken sentence at frame 34948.
        const info = key === 'sentence' && frame < 34948
          ? {context:facts.sentence.context, title:'Приговор', detail:'Пункт «а» ч. 2 ст. 161 УК РФ\n\u00a0'}
          : facts[key as keyof typeof facts];
        return (
          <Sequence key={key} from={from} durationInFrames={durationInFrames} layout="none" name={facts[key as keyof typeof facts].title}>
            <FactCard right={['criminalCode','visit'].includes(key)} fact={info} duration={durationInFrames} />
          </Sequence>
        );
      })}
      {project.scenes.filter(({title}) => title).map(({title, from}) => (
        <Sequence key={title} from={from} durationInFrames={108} layout="none" name={title}>
          <ChapterTitle title={title} duration={108} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
