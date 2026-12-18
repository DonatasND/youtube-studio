import {Composition, Folder, registerRoot, Series} from 'remotion';
import {NeZdes} from '../../Channels/NeZdes/Compositions';
import project from '../../System/Diagnostics/000 - Technical Test/Project.json';
import {Motion} from '../../System/Diagnostics/000 - Technical Test/Scenes/001 - Motion';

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
  <>
    <NeZdes />
    <Folder name="Diagnostics">
      <Composition
        id={project.id}
        component={TechnicalTest}
        width={project.width}
        height={project.height}
        fps={project.fps}
        durationInFrames={project.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0)}
      />
    </Folder>
  </>
);

registerRoot(Root);
