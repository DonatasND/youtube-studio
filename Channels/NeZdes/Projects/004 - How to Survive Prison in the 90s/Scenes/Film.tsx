import {AbsoluteFill, Html5Audio, Img, Sequence, useCurrentFrame, useRemotionEnvironment} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';
import {Plane} from '../../../../../Engine/Components/Scene';
import project from '../Project.json';
import {ChapterTitle, FactCard, facts, fictionNotice} from './Overlays';

const pictures = project.scenes.flatMap(({shots}) => shots);
const fps = project.fps;
const frameFor = (seconds: number) => Math.round(seconds * fps);
const imageUrl = (image: string): string => require('../Assets/' + image + '.png');
const narration = require('../Audio/Master.mp3');
const score = require('../Audio/Score.wav');
const atmosphere = require('../Audio/Atmosphere.wav');
const foley = require('../Audio/Foley.wav');

type Cue = [at: number, duration: number, offset: number, gain: number];
const scoreCues: Cue[] = [
  [0, 84, 0, .25], [176, 31, 14, .22], [342, 42, 30, .19],
  [806, 34, 3, .22], [979, 36, 34, .17], [1104, 33, 56, .20],
  [1375, 35, 41, .17], [1664, 45, 28, .22], [1753, 42, 52, .21],
  [1871, 86, 2, .24], [1982, 85, 8, .23],
];
const atmosphereCues: Cue[] = [
  [0, 14, 1, .085], [54, 15, 0, .085], [87, 15, 0, .048],
  [151, 13, 18, .080], [195, 13, 0, .070], [233, 13, 1, .053],
  [318, 12, 0, .062], [477, 12, 19, .053], [549, 15, 0, .074],
  [595, 14, 0, .070], [626, 13, 2, .073], [726, 14, 55, .058],
  [806, 14, 34, .053], [837, 15, 35, .080], [862, 15, 34, .060],
  [952, 15, 35, .049], [1108, 15, 0, .061], [1131, 15, 35, .077],
  [1244, 16, 54, .090], [1280, 15, 35, .060], [1317, 13, 36, .053],
  [1355, 15, 34, .056], [1380, 13, 18, .063], [1440, 12, 35, .056],
  [1460, 15, 54, .076], [1473, 15, 34, .063], [1526, 14, 36, .062],
  [1592, 16, 54, .082], [1644, 15, 34, .046], [1689, 15, 54, .052],
  [1752, 14, 0, .063], [1812, 15, 34, .055], [1849, 14, 36, .052],
  [1875, 15, 0, .076], [1938, 15, 0, .070], [1964, 14, 1, .056],
  [1974, 13, 18, .072], [1991, 15, 54, .056], [2021, 16, 53, .063],
  [2041, 13, 18, .077], [2053, 14, 18, .074],
];
const foleyCues: Cue[] = [
  [0, 2.8, 1.85, .19], [55.6, 2.6, 9.85, .20], [392, 3.1, 18.9, .16],
  [1308, 3.1, 18.9, .17], [1595, 3.5, 25.25, .16], [1938.3, 2.8, 1.85, .17],
  [1957.6, 4.7, 14.2, .21],
];
const cameraByPicture: Record<string, [targetZoom: number, x: number, y: number, startZoom?: number]> = {
  'Gate-Road':[1.036,.67,.53],
  'Dorm-Cookies':[1.28,.06,.64,1.28],
  'Gate-Bag':[1.29,.12,.43,1.29],
  'Mother-Prices':[1.26,.02,.22,1.26],
  Yard:[1.028,.45,.52],
  Riverside:[1.036,.55,.49],
  'Market-Rain':[1.056,.51,.20,1.046],
  'Remand-Corridor':[1.033,.48,.47],
  'Colony-Dorm':[1.025,.58,.52],
  'Pavel-Departure-Wide':[1.029,.56,.47],
  'Bus-Home':[1.030,.49,.48],
};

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
      <Html5Audio src={narration} />
      {cueSequences(score, scoreCues, 3.7, 'Музыка')}
      {cueSequences(atmosphere, atmosphereCues, 1.0, 'Атмосфера')}
      {cueSequences(foley, foleyCues, .15, 'Шумы')}
    </>
  );
}

export function PrisonNineties() {
  const frame = useCurrentFrame();
  const {isStudio} = useRemotionEnvironment();
  const upcoming = pictures.findIndex(({from}) => from > frame);
  const i = upcoming < 0 ? pictures.length - 1 : upcoming - 1;
  const shot = pictures[i];
  const next = pictures[i + 1];
  const length = (next?.from ?? project.durationInFrames) - shot.from;
  const [targetZoom, x, y, startZoom = 1] = cameraByPicture[shot.image] ?? [1, .5, .5];
  const zoom = track(frame - shot.from, [0, length], [startZoom, targetZoom]);
  const focus = {x: x * project.width, y: y * project.height};
  return (
    <AbsoluteFill style={{backgroundColor: '#111311', overflow: 'hidden'}}>
      <Soundtrack />
      <Plane camera={{zoom, target:focus, frame:focus}}>
        <Img key={shot.from} src={imageUrl(shot.image)}
          style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </Plane>
      {isStudio && next && <Img src={imageUrl(next.image)}
        style={{position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none'}} />}
      {frame < 140 && <div style={{
        position: 'absolute', left: 87, bottom: 86, padding: '16px 21px',
        color: '#f7f6f1', background: '#101512d4', font: '400 32px "Segoe UI", Arial, sans-serif',
        opacity: track(frame, [0, 8, 118, 139], [.83, 1, 1, 0]),
      }}>{fictionNotice}</div>}
      {project.facts.map(({key, from, durationInFrames}) => {
        const chapter = project.scenes.find(({title, from: s}) => title && from >= s && from < s + 75);
        const start = chapter ? chapter.from + 75 : from;
        return (
          <Sequence key={key} from={start} durationInFrames={durationInFrames} layout="none" name={facts[key as keyof typeof facts].title}>
            <FactCard fact={facts[key as keyof typeof facts]} duration={durationInFrames} />
          </Sequence>
        );
      })}
      {project.scenes.filter(({title}) => title).map(({title, from}) => (
        <Sequence key={title} from={from - 15} durationInFrames={90} layout="none" name={title}>
          <ChapterTitle title={title} duration={90} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
