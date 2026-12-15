import {Composition, registerRoot, Series} from 'remotion';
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

const Root = () => (
  <>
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
  </>
);

registerRoot(Root);
