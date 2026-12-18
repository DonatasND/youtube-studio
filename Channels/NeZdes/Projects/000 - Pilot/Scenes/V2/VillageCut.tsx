import {AbsoluteFill, Html5Audio, useCurrentFrame} from 'remotion';
import {Character} from '../../../../../../Engine/Components/Character';
import {blink} from '../../../../../../Engine/Components/Motion';
import {mainCharacter} from '../../../../Library/Characters/Main Character/Model';
import {ease} from '../Film';
import {Journey} from './Journey';
import {House} from './House';
import {Dawn} from './Dawn';

export function VillageCut(){
  const f=useCurrentFrame();
  const face=(f>=112 && f<155)||(f>=1185 && f<1221)||(f>=1360 && f<1524);
  const listen=ease(f,1411,15),turn=ease(f,1509,16);
  const fear=f<155 ? .46 : f<1221 ? .29+.25*ease(f,1185,30):.55+.28*listen;
  return <AbsoluteFill style={{background:'#040509'}}>
    <Html5Audio src={require('../../Audio/Narration.mp3')} volume={.92}/>
    <Html5Audio src={require('../../Audio/Mist.wav')}/>
    {f>=1593?<Dawn/>:f>=1569?null:f>=155 && f<683?<Journey f={f}/>:<House f={f}/>}
    {f>=609 && f<683 && <AbsoluteFill style={{filter:'brightness(.39) saturate(.58)'}}>
      <Character model={mainCharacter} x={285} y={2580} scale={2.25} state={{direction:'back'}}/>
    </AbsoluteFill>}
    {face && <AbsoluteFill style={{backdropFilter:'blur(8px) brightness(.66)',filter:'sepia(.26) brightness(.81)'}}>
      <Character model={mainCharacter} x={f<1360?858:673} y={f<1360?4080:3590}
        scale={f<1360?4:3.46} state={{direction:'quarter',expression:'Fear',intensity:fear,
          blink:blink(f,1395),gaze:[.39+.61*listen,.54-.65*listen],tilt:4-6*listen-4*turn,lean:-listen+3*turn}}/>
      <AbsoluteFill style={{background:'linear-gradient(105deg,#0b0c2099,transparent 55%,#ff962d30)'}}/>
    </AbsoluteFill>}
  </AbsoluteFill>;
}
