import waking from '../../Projects/007 - The Man Who Woke Up in 1986/Project.json';
import {Waking} from '../../Projects/007 - The Man Who Woke Up in 1986/Scenes/Film';
import film from '../../Projects/006 - Integrated Production Test/Project.json';
import {TestReflection} from '../../Projects/006 - Integrated Production Test/Scenes/TestReflection';
import {Knocks} from '../../Projects/006 - Integrated Production Test/Scenes/Knocks';
import {Trapped} from '../../Projects/006 - Integrated Production Test/Scenes/Trapped';
import scene from '../../Projects/005 - Scene Direction Foundation Test/Project.json';
import {Coast} from '../../Projects/005 - Scene Direction Foundation Test/Scenes/Coast';
import {Room} from '../../Projects/005 - Scene Direction Foundation Test/Scenes/Room';
import motion from '../../Projects/004 - Motion Foundation Test/Project.json';
import {MotionDiagnostics} from '../../Projects/004 - Motion Foundation Test/Scenes/MotionDiagnostics';
import diagnostic from '../../Projects/003 - Character Foundation Test/Project.json';
import {Diagnostics} from '../../Projects/003 - Character Foundation Test/Scenes/Diagnostics';
import {Composition, Html5Audio, registerRoot, Series, useCurrentFrame} from 'remotion';
import {VillageCut} from '../../Projects/002 - The Missing Village/Scenes/V2/VillageCut';
import pilot from '../../Projects/002 - The Missing Village/Project.json';
import {Photograph} from '../../Projects/002 - The Missing Village/Scenes/001 - Photograph';
import {WrongTurn} from '../../Projects/002 - The Missing Village/Scenes/002 - WrongTurn';
import {Village} from '../../Projects/002 - The Missing Village/Scenes/003 - Village';
import {Window} from '../../Projects/002 - The Missing Village/Scenes/004 - Window';
import {Inside} from '../../Projects/002 - The Missing Village/Scenes/005 - Inside';
import {Discovery} from '../../Projects/002 - The Missing Village/Scenes/006 - Discovery';
import {DateReveal} from '../../Projects/002 - The Missing Village/Scenes/007 - DateReveal';
import {Stranger} from '../../Projects/002 - The Missing Village/Scenes/008 - Stranger';
import {Blackout} from '../../Projects/002 - The Missing Village/Scenes/009 - Blackout';
import {Field} from '../../Projects/002 - The Missing Village/Scenes/010 - Field';
import project from '../../Projects/000 - Technical Test/Project.json';
import {Motion} from '../../Projects/000 - Technical Test/Scenes/001 - Motion';
import design from '../../Projects/001 - Motion Design Test/Project.json';
import {Introduction} from '../../Projects/001 - Motion Design Test/Scenes/001 - Introduction';
import {Transformation} from '../../Projects/001 - Motion Design Test/Scenes/002 - Transformation';
import {Dimension} from '../../Projects/001 - Motion Design Test/Scenes/003 - Dimension';
import {Resolution} from '../../Projects/001 - Motion Design Test/Scenes/004 - Resolution';

const scenes: Record<string, typeof Motion> = {Motion};

const TechnicalTest = () => (
  <Series>
    {project.scenes.map(({id, durationInFrames}, index) => {
      const Scene = scenes[id];
      if (!Scene) throw new Error(`Unknown scene: ${id}`);
      return (
        <Series.Sequence key={index} durationInFrames={durationInFrames}>
          <Scene />
        </Series.Sequence>
      );
    })}
  </Series>
);

const designScenes: Record<string, typeof Motion> = {Introduction, Transformation, Dimension, Resolution};
const MotionDesignTest = () => (
  <Series>
    {design.scenes.map(({id, durationInFrames}) => {
      const Scene = designScenes[id];
      return <Series.Sequence key={id} durationInFrames={durationInFrames}><Scene /></Series.Sequence>;
    })}
  </Series>
);

const pilotScenes: Record<string, typeof Motion> = {Photograph, WrongTurn, Village, Window, Inside, Discovery, DateReveal, Stranger, Blackout, Field};
const narration = require('../../Projects/002 - The Missing Village/Audio/Narration.mp3');
const TheMissingVillage = () => (
  <>
    <Html5Audio src={narration} />
    <Series>
      {pilot.scenes.map(({id, durationInFrames}) => {
        const Scene = pilotScenes[id];
        return <Series.Sequence key={id} durationInFrames={durationInFrames}><Scene /></Series.Sequence>;
      })}
    </Series>
  </>
);

const SceneDiagnostics = () => {
  const frame=useCurrentFrame(), cut=scene.scenes[0].durationInFrames;
  return frame<cut ? <Coast frame={frame}/> : <Room frame={frame-cut}/>;
};

const sound = require('../../Projects/006 - Integrated Production Test/Audio/Glass.wav');
const IntegratedProductionTest = () => {
  const f=useCurrentFrame();
  const split=film.scenes[0].durationInFrames;
  const Scene=f<split?TestReflection:f<split+film.scenes[1].durationInFrames?Knocks:Trapped;
  return <><Scene f={f}/><Html5Audio src={sound}/></>;
};

const Root = () => (
  <>
  <Composition id={waking.id} component={Waking} width={waking.width} height={waking.height}
    fps={waking.fps} durationInFrames={waking.durationInFrames} />
  <Composition id={film.id} component={IntegratedProductionTest} width={film.width} height={film.height}
    fps={film.fps} durationInFrames={film.durationInFrames} />
  <Composition id={scene.id} component={SceneDiagnostics} width={scene.width} height={scene.height}
    fps={scene.fps} durationInFrames={scene.scenes.reduce((n,s)=>n+s.durationInFrames,0)} />
  <Composition id="TheMissingVillageV2" component={VillageCut} width={pilot.width}
    height={pilot.height} fps={pilot.fps} durationInFrames={pilot.durationInFrames} />
  <Composition id={pilot.id} component={TheMissingVillage} width={pilot.width}
    height={pilot.height} fps={pilot.fps} durationInFrames={pilot.durationInFrames} />
  <Composition
    id={project.id}
    component={TechnicalTest}
    width={project.width}
    height={project.height}
    fps={project.fps}
    durationInFrames={project.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0)}
  />
  <Composition
    id={design.id}
    component={MotionDesignTest}
    width={design.width}
    height={design.height}
    fps={design.fps}
    durationInFrames={design.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0)}
  />
  <Composition id={motion.id} component={MotionDiagnostics} width={motion.width}
    height={motion.height} fps={motion.fps} durationInFrames={motion.scenes[0].durationInFrames} />
  <Composition id={diagnostic.id} component={Diagnostics} width={diagnostic.width}
    height={diagnostic.height} fps={diagnostic.fps} durationInFrames={diagnostic.scenes[0].durationInFrames} />
  </>
);

registerRoot(Root);
