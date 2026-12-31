import pass from './Projects/005 - Dyatlov Pass/Project.json';
import {Opening} from './Projects/005 - Dyatlov Pass/Scenes/Opening';
import sunrise from './Projects/003 - The Last Sunrise/Project.json';
import {Sunrise} from './Projects/003 - The Last Sunrise/Scenes/Film';
import prison from './Projects/004 - How to Survive Prison in the 90s/Project.json';
import {PrisonNineties} from './Projects/004 - How to Survive Prison in the 90s/Scenes/Film';
import {Composition, Folder, Html5Audio, Series} from 'remotion';
import message from './Projects/002 - The Message From Someone Who Does Not Exist Yet/Project.json';
import {Film as Message} from './Projects/002 - The Message From Someone Who Does Not Exist Yet/Scenes/Film';
import waking from './Projects/001 - The Man Who Woke Up in 1986/Project.json';
import {Waking} from './Projects/001 - The Man Who Woke Up in 1986/Scenes/Film';
import {VillageCut} from './Projects/000 - Pilot/Scenes/V2/VillageCut';
import pilot from './Projects/000 - Pilot/Project.json';
import {Photograph} from './Projects/000 - Pilot/Scenes/001 - Photograph';
import {WrongTurn} from './Projects/000 - Pilot/Scenes/002 - WrongTurn';
import {Village} from './Projects/000 - Pilot/Scenes/003 - Village';
import {Window} from './Projects/000 - Pilot/Scenes/004 - Window';
import {Inside} from './Projects/000 - Pilot/Scenes/005 - Inside';
import {Discovery} from './Projects/000 - Pilot/Scenes/006 - Discovery';
import {DateReveal} from './Projects/000 - Pilot/Scenes/007 - DateReveal';
import {Stranger} from './Projects/000 - Pilot/Scenes/008 - Stranger';
import {Blackout} from './Projects/000 - Pilot/Scenes/009 - Blackout';
import {Field} from './Projects/000 - Pilot/Scenes/010 - Field';

const pilotScenes: Record<string, typeof Photograph> = {Photograph, WrongTurn, Village, Window, Inside, Discovery, DateReveal, Stranger, Blackout, Field};
const narration = require('./Projects/000 - Pilot/Audio/Narration.mp3');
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

export const NeZdes = () => (
  <Folder name="NeZdes">
    <Folder name="Pilot">
      <Composition id={pilot.id} component={TheMissingVillage} width={pilot.width}
        height={pilot.height} fps={pilot.fps} durationInFrames={pilot.durationInFrames} />
      <Composition id="TheMissingVillageV2" component={VillageCut} width={pilot.width}
        height={pilot.height} fps={pilot.fps} durationInFrames={pilot.durationInFrames} />
    </Folder>
    <Composition id={waking.id} component={Waking} width={waking.width} height={waking.height}
      fps={waking.fps} durationInFrames={waking.durationInFrames} />
    <Composition id={message.id} component={Message} width={message.width} height={message.height}
      fps={message.fps} durationInFrames={message.durationInFrames} />
    <Composition id={sunrise.id} component={Sunrise} width={sunrise.width} height={sunrise.height}
      fps={sunrise.fps} durationInFrames={sunrise.durationInFrames} />
    <Composition id={pass.id} component={Opening} width={pass.width} height={pass.height}
      fps={pass.fps} durationInFrames={pass.durationInFrames} />
    <Composition id={prison.id} component={PrisonNineties} width={prison.width} height={prison.height}
      fps={prison.fps} durationInFrames={prison.durationInFrames} />
  </Folder>
);
