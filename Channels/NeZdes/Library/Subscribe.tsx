import {useCurrentFrame} from 'remotion';
import {Reveal} from '../../../Engine/Components/Graphics';
import {track} from '../../../Engine/Components/Motion';

export function Subscribe({from,duration=120,x=1400,y=895,accent='#ffbe73'}:{
  from:number;duration?:number;x?:number;y?:number;accent?:string;
}) {
  const f=useCurrentFrame()-from;
  const lift=track(Math.min(f,duration-1-f),[0,16],[26,0]);
  return <Reveal from={from} duration={duration} style={{left:x,top:y+lift,display:'flex',
    alignItems:'center',gap:20,padding:'14px 30px 16px 18px',background:'#081824f5',
    border:'1px solid #ffffff40',borderRadius:52,boxShadow:'0 8px 24px #0004'}}>
    <svg width={62} height={62} viewBox="-32 -32 64 64">
      <circle r={29} fill={accent}/>
      <path transform={'rotate('+track(f,[0,28],[-60,0])+')'} d="M-6 -6 L13 -20 L6 6 L-13 20Z" fill="#10232f"/>
      <circle r={3} fill={accent}/>
    </svg>
    <div><div style={{fontSize:17,letterSpacing:5,color:accent,fontWeight:700}}>НЕ ЗДЕСЬ</div>
      <div style={{fontSize:30,fontWeight:600}}>Подписаться</div></div>
  </Reveal>;
}
