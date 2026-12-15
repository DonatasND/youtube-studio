import {Composition, registerRoot, Series} from 'remotion';
import project from '../../Projects/000 - Technical Test/Project.json';
import {Motion} from '../../Projects/000 - Technical Test/Scenes/001 - Motion';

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

const Root = () => (
  <Composition
    id={project.id}
    component={TechnicalTest}
    width={project.width}
    height={project.height}
    fps={project.fps}
    durationInFrames={project.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0)}
  />
);

registerRoot(Root);
