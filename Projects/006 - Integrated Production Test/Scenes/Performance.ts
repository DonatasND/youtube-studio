import {blink,track} from '../../../Engine/Components/Motion';
import {type Acting, impact} from './Actor';

export const hits=[342,455,533,687];
export const beat=(f:number)=>Math.max(...hits.map(n=>track(f,[n-2,n,n+9],[0,1,0])));

export function pose(f:number,other:boolean):Acting {
  const end=f>=540;
  const lift=track(f,[163,177,214,224,237,281],[0,-.04,1,.97,.97,0]);
  const arm=other && f>=224 ? .97 : lift;
  const defend=other?0:track(f,[457,478,503,529],[0,1,.92,1]);
  const recoil=Math.max(...hits.map(n=>track(f,[n-32,n-9,n,n+6,n+26],[0,1,0,.54,0])));
  const wall=other?track(f,[280,314],[0,1]):0;
  const flinch=other?0:Math.max(...hits.map(n=>track(f,[n,n+8,n+23],[0,1,0])));
  const gaze=track(f,[0,66,119,128,168,195,222,247,266,280,343,352,397,410,455,478,566,576,607,625,647],
    [.72,.88,.88,1,1,.74,.74,.97,.97,.94,.94,.98,.98,1,1,.91,.97,-.31,-.31,1,.82]);
  const responding=!other && f>=284;
  const wary=!other && f>=107 && f<284;
  const smile=other&&!end&&f>=238;
  const commonTilt=track(f,[12,56,86,138,178,215],[0,-6,-6,3,2,0]);
  return {
    direction:'quarter',
    lean:other && f>=238 ? track(f,[238,314],[2,2.7])-recoil*5.4 :
      track(f,[10,61,125,155,204,238,282,358,382,421,463,538],[0,1,1,2.4,2,2,-1,1.9,-3,-1.7,-3,-3]),
    shoulder:-34*arm-86*defend+wall*(-3.02+recoil*47),
    raisedArm:defend>0,
    elbow:6+96*arm+102*defend+wall*(1.88+recoil*12.5),
    wrist:-11*arm+5*defend+wall*(-1.33+recoil*8),
    spread:.07+.89*arm+.41*defend+wall*(.0667-recoil*.55),
    tilt:end?track(f,[547,593,628,657,687,706],[6,-4,4,0,-6,1]):
      smile?track(f,[238,303,342,440,533],[0,-7,-3,-5,-3])+recoil*3:
      commonTilt+track(f,[239,287,352,385,432,473,532],[0,5,4,-7,-2,7,5]),
    gaze:[smile?1:gaze,smile?-.13:track(f,[149,198,224,261,288,342,354,394,411,557,612,668],
      [0,.67,.67,.97,.04,.04,1,.57,.05,0,.19,-.15])],
    blink:Math.max(blink(f,39),other?0:Math.max(track(f,[101,106,112,118],[0,1,1,0]),blink(f,281),flinch,track(f,[473,483,506,524],[0,.91,.72,1])),end?blink(f,614):0),
    expression:end||responding?'Fear':smile?'Happiness':wary?'Concern':'Interest',
    intensity:end?track(f,[545,608,646,687,719],[.96,.68,1,.87,1]):
      smile?track(f,[238,313,342,399,504,532],[0,1,.74,.96,.78,1]):
      responding?track(f,[284,339,366,415,472,533],[0,.48,.94,.68,1,.96]):
      wary?track(f,[107,147,224,266,284],[0,.83,.47,.86,0]):track(f,[0,59,106],[.08,.57,0]),
  };
}

export const origin=impact(pose(hits[0],true));
