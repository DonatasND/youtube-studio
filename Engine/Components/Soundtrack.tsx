import {useMemo} from 'react';
import {Html5Audio,Sequence,useVideoConfig} from 'remotion';
import {gainAt,speechWindows,type Cue,type Levels} from './Mix';

export function Soundtrack({cues,levels}:{cues:readonly Cue[];levels?:Levels}) {
  const {fps}=useVideoConfig();
  const windows=useMemo(()=>speechWindows(cues,fps),[cues,fps]);
  return <>{cues.map(c=>
    <Sequence key={c.name} name={c.name} from={c.from} durationInFrames={c.duration} layout="none">
      <Html5Audio src={c.src} trimBefore={c.trim??0}
        volume={local=>gainAt(c,c.from+local,windows,levels)}/>
    </Sequence>)}</>;
}
