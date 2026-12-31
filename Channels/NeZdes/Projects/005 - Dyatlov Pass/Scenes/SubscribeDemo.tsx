import {interpolateColors} from 'remotion';

export function SubscribeDemo({t}:{t:number}){
 if(t<0||t>=240)return null;
 const ease=(a:number,b:number)=>{
  const p=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return p*p*(3-2*p);
 };
 const visible=ease(0,18)-ease(220,239),cursor=ease(38,51)-ease(201,218);
 const u=ease(40,84),v=ease(115,155);
 const x=99+230*u+196*v,y=163-83*u-28*Math.sin(Math.PI*u)-10*v-18*Math.sin(Math.PI*v);
 const down=(at:number)=>ease(at-5,at)-ease(at,at+7);
 const sub=ease(94,108),like=ease(165,177);
 const hover=ease(75,84)-ease(114,128),over=ease(143,155)-ease(193,209);
 return <div style={{position:'absolute',bottom:86,left:108,width:600,height:142,background:'#19191bf5',borderRadius:36,
  display:'flex',alignItems:'center',justifyContent:'space-evenly',boxShadow:'0 8px 26px #0006',opacity:visible,
  transform:'translateY('+(1-visible)*24+'px)',pointerEvents:'none'}}>
  <div style={{width:414,height:98,borderRadius:55,position:'relative',background:interpolateColors(sub,[0,1],['#df1222','#424245']),
   filter:'brightness('+(1+hover*.13)+')',transform:'scale('+(1-.045*down(94))+')'}}>
   {['Подписаться','Вы подписаны'].map((label,i)=><div key={label} style={{position:'absolute',inset:0,textAlign:'center',
    font:'600 46px/98px Segoe UI',color:'white',opacity:i?sub:1-sub}}>{label}</div>)}
  </div>
  <div style={{width:108,height:108,display:'grid',placeItems:'center',borderRadius:'50%',background:'rgba(255,255,255,'+over*.1+')',
   transform:'scale('+(1-.1*down(165))+')'}}>
   <svg width="69" height="69" viewBox="0 0 24 24" fill={interpolateColors(like,[0,1],['#aaaab0','#ff2937'])}>
    <path d="M2 10h4v12H2zm6 12V10l5-8q1-1 2 0t.7 3L15 9h5q3 0 2 4l-2.6 7Q19 22 17 22Z"/>
   </svg>
  </div>
  <svg width="49" height="62" viewBox="-4 -4 49 62" style={{position:'absolute',left:x-4,top:y-4,opacity:cursor,transformOrigin:'4px 4px',transform:'scale('+(1-.08*(down(94)+down(165)))+')'}}>
   <path d="M0 0L2 44L13 34L22 52L31 48L22 30L38 29Z" fill="white" stroke="#101013" strokeWidth="3" strokeLinejoin="round"/>
  </svg>
 </div>;
}