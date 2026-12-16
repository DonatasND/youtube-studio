import {Character, type Context} from '../../../Engine/Components/Character';
import {attachment, blink, place, track, type Transform} from '../../../Engine/Components/Motion';
import {armAnchors, mainCharacter, type Quarter} from '../../../Library/Characters/Main Character/Model';

export const contact = 45;
export const release = 125;
export const root = {x:935,y:1600,scale:1.52};

// На границах контакта движение на мгновение останавливается.
export function reach(t:number, react:boolean):Quarter {
  const phase = [0,10,contact,55,89,101,release,135,166];
  return {
    direction:'quarter',
    shoulder:track(t,phase,[0,4,-30,-30,react ? -28 : -19,react ? -24 : -19,-30,-30,0]),
    elbow:track(t,phase,[5,9,54,54,react ? 108 : 103,react ? 104 : 103,54,54,5]),
    wrist:track(t,[8,40,58,90,120,139,166],[0,-4,-4,7,-4,-4,0]),
    lean:track(t,[8,40,55,94,release,138,169],[0,-2,-2,1.3,-2,-2,0]),
    gaze:[track(t,[0,8,57,90,137,156],[0,.91,.91,.48,.9,0]),track(t,[0,10,57,92,122,155],[0,1,1,.6,1,0])],
    tilt:track(t,[4,25,58,87,126,164],[0,5,5,2,5,0]),
    blink:Math.max(blink(t,16),blink(t,148)),
    expression:react?'Surprise':'Interest',
    intensity:track(t,[12,31,66,95,119,164],[0,.27,.27,react ? .92 : .6,.31,0]),
  };
}

export function cardPose(t:number, react=false) {
  return attachment(t,contact,release,f=>armAnchors(root,reach(f,react)).grip);
}
function card(g:Context, pose:Transform) {
  place(g,pose,{x:14,y:48});
  g.fillStyle='#efe8d6';g.strokeStyle='#48372a';g.lineWidth=2;
  g.beginPath();g.roundRect(0,0,124,80,5);g.fill();g.stroke();
  g.fillStyle='#1f5961';g.fillRect(7,7,110,47);
  g.fillStyle='#f7c667';g.beginPath();g.arc(92,23,10,0,Math.PI*2);g.fill();
  g.fillStyle='#86c6b5';g.fill(new Path2D('M7 54 L35 30 L57 45 L77 33 L110 54Z'));
  g.fillStyle='#554732';g.font='bold 11px Arial';g.fillText('A   /   07',12,71);
  g.fillRect(78,66,37,2);
}

export function Interaction({t,react=false}:{t:number;react?:boolean}) {
  const dock=cardPose(contact);
  const close=track(t,[contact,54,release,134],[0,1,1,0]);
  const open=track(t,[8,37,137,160],[0,1,1,0],'in');
  return <>
    <div style={{position:'absolute',left:dock.x+76,top:dock.y+32*root.scale,width:93,height:600,
      borderTop:'7px solid #53686b',background:'linear-gradient(90deg,#acb9b6,#c6cfcc)'}}/>
    <Character model={mainCharacter} {...root} state={{...reach(t,react),
      pinch:{open,grip:close,betweenFingers:g=>card(g,cardPose(t,react))}}}/>
  </>;
}
