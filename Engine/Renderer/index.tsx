import {Composition, Folder, registerRoot, Series} from 'remotion';
import {NeZdes} from '../../Channels/NeZdes/Compositions';
import {HarborStudy} from '../../System/Diagnostics/002 - Visual Study/Harbor';
import {MixStudy} from '../../System/Diagnostics/003 - Mix Study/MixStudy';
import {SevenMinutes,lengthFrames} from '../../System/Diagnostics/004 - Seven Minutes/SevenMinutes';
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
      <Composition id="SevenMinutes" component={SevenMinutes} width={1920} height={1080} fps={30} durationInFrames={lengthFrames}/>
      <Composition id="MixStudy" component={MixStudy} width={1920} height={1080} fps={30} durationInFrames={360}/>
      <Composition id="VisualStudy" component={HarborStudy} width={1920} height={1080} fps={30} durationInFrames={600}/>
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
