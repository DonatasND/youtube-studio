import {AbsoluteFill, Img} from 'remotion';
import {Character} from '../../../Engine/Components/Character';
import {attachment, blink, track} from '../../../Engine/Components/Motion';
import {contactShadow, light, Plane, screen, type Camera} from '../../../Engine/Components/Scene';
import {armAnchors, mainCharacter, type Quarter} from '../../../Library/Characters/Main Character/Model';
import {Desk, photo} from './Desk';

const room=require('../Assets/Room.png');
export const root={x:780,y:965,scale:.84};
export const contact=290, release=502;

export function actor(f:number):Quarter {
  const phase=[0,178,219,contact,305,369,407,440,release,517,578];
  return {
    direction:'quarter',
    gaze:[track(f,[80,91,340,371,446,491,550,567],[.28,.56,.56,.32,.32,.56,.56,.32]),
      track(f,[81,94,312,374,444,494,552,570],[-.18,1,1,1,1,1,1,-.12])],
    blink:Math.max(...[45,116,231,355,481,556].map(at=>blink(f,at))),
    tilt:track(f,[95,144,307,374,416,502,550,585],[0,7,7,5,4,7,7,0]),
    expression:'Surprise',
    intensity:track(f,[119,152,209,358,396,432,504,576],[0,.32,.13,.13,.79,.64,.19,0]),
    lean:track(f,[126,185,225,279,305,380,440,493,524,581],[0,1.3,1.3,-2,-2,1,1,-2,-2,0]),
    shoulder:track(f,phase,[0,0,4,-30,-30,-19,-22,-22,-30,-30,0]),
    elbow:track(f,phase,[5,5,11,44,44,80,87,87,44,44,5]),
    wrist:track(f,[213,278,306,372,414,440,496,516,563],[0,-10,-10,12,9,9,-10,-10,0]),
  };
}

export function photograph(f:number) {
  return attachment(f,contact,release,t=>{
    const grip=armAnchors(root,actor(t)).grip;
    return {...grip,rotation:grip.rotation-4};
  });
}
const dock=photograph(contact);

// Склейки меняют только камеру. Часы персонажа и реквизита общие для всех планов.
export function shot(f:number):Camera {
  if(f<105) return {target:{x:track(f,[0,98],[1000,926]),y:540},zoom:1.055};
  if(f<185) return {target:{x:830,y:247},zoom:3.73};
  if(f<268) return {target:{x:889,y:418},zoom:track(f,[185,267],[1.56,1.73])};
  if(f<382) return {target:{x:914,y:track(f,[302,381],[dock.y-16,366])},zoom:4.15};
  if(f<455) return {target:{x:844,y:285},zoom:2.55};
  return {target:{x:track(f,[518,599],[885,948]),y:track(f,[518,599],[402,540])},
    zoom:track(f,[518,599],[1.7,1.07])};
}

export function Room({frame:f}:{frame:number}) {
  const camera=shot(f), pose=photograph(f);
  const close=track(f,[contact,302,release,515],[0,1,1,0]);
  const open=track(f,[208,275,518,568],[0,1,1,0]);
  return <AbsoluteFill style={{background:'#382619'}}>
    <Plane camera={camera} depth={.91}>
      <Img src={room} style={{position:'absolute',left:-40,top:-22,width:2000,height:1125,
        filter:'blur('+Math.max(0,camera.zoom-1.25)*.74+'px)'}}/>
    </Plane>
    <Plane camera={camera}>
      <div style={contactShadow({x:619,y:982},620,80,.54)}/>
      {[-52,55].map(dx=><div key={dx} style={contactShadow({x:root.x+dx,y:root.y-3},145,30,.95)}/>)}
      {[-43,63].map(dx=><div key={dx} style={contactShadow({x:root.x+dx,y:root.y+(dx<0?-2:-9)},119,15,1)}/>)}
      <Desk dock={dock} lift={dock.y-pose.y}/>
    </Plane>
    <AbsoluteFill style={light(.94,1.045,.105)}>
      <Character model={mainCharacter} {...screen(camera,root)} state={{...actor(f),
        pinch:{open,grip:close,betweenFingers:g=>photo(g,screen(camera,pose))}}}/>
    </AbsoluteFill>
    <Plane camera={camera} depth={1.42} style={{filter:'blur(3px)'}}>
      <svg width="1920" height="1080" style={{overflow:'visible'}}>
        <g transform="translate(360 765) rotate(5)" stroke="#21100b" strokeWidth="7" fill="#492415">
          {[0,332].map(x=><g key={x}>
            <rect x={x} y="0" width="38" height="471" rx="14"/>
            <circle cx={x+19} cy="3" r="26"/>
            <path d={`M${x+24} 36v362`} stroke="#98512b"/>
          </g>)}
          <path d="M35 41Q186 -13 334 41V106Q180 56 35 106Z"/>
          <path d="M40 46Q186 -6 330 46" fill="none" stroke="#ad6936"/>
          {[87,162,237].map(x=><rect key={x} x={x} y="90" width="42" height="360"/>)}
        </g>
        <path d="M-180 800 Q68 830 211 954 T566 1140 H-180Z" fill="#221512"/>
        <path d="M-180 810 Q68 840 211 964 T566 1150" stroke="#57301a" strokeWidth="17" fill="none"/>
      </svg>
    </Plane>
    <AbsoluteFill style={{background:'linear-gradient(112deg,#160f1940,transparent 46%,#ffc2591b 80%),radial-gradient(ellipse,transparent 55%,#140b114d)'}}/>
  </AbsoluteFill>;
}
