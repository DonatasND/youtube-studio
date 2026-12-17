import {AbsoluteFill} from 'remotion';

const spokes = Array.from({length:12},(_,i)=>i*Math.PI/6);
const people = [
  {x:507,y:299,r:31,color:'#306095',hair:'#72442c'},
  {x:652,y:362,r:25,color:'#dca326',hair:'#ac5329'},
  {x:797,y:308,r:30,color:'#bd4740',hair:'#a54f25'},
];

function Crayon(){
  return <svg viewBox="0 0 960 620" width="100%" height="100%" strokeLinejoin="round" strokeLinecap="round" fill="none" strokeWidth="7">
    <path d="M37 514Q218 493 406 517T928 511M62 531L347 519L205 540L832 522L701 536L893 530" stroke="#719552"/>
    <path d="M101 504L245 277L370 505M166 505L245 277L305 507" stroke="#52778d"/>
    <g transform="translate(245 266)" stroke="#4974aa">
      <ellipse rx="178" ry="174"/>
      <ellipse rx="169" ry="166" strokeWidth="3"/>
      {spokes.map((a,i)=>{
        const x=175*Math.sin(a),y=172*Math.cos(a);
        return <g key={i}>
          <path d={`M0 0L${x} ${y}`} strokeWidth="4"/>
          <path transform={`translate(${x} ${y})`} d="M-17 1L0 -16L18 2L16 26L-15 25Z" stroke="#b57b25" fill="#f3b73e"/>
        </g>;
      })}
      <circle r="16" fill="#cd4f36" stroke="#cd4f36"/>
    </g>
    <g transform="translate(731 139)" stroke="#e8a41b">
      {spokes.map((_,i)=><path key={i} transform={`rotate(${i*30})`} d={`M0 -64L4 ${-86-i%3*13}`}/>)}
      <circle r="51" fill="#ffcf44"/>
      <path d="M-18 10Q0 31 22 5M-18 -14v2M17 -14v2" stroke="#a55924" strokeWidth="5"/>
    </g>
    <path stroke="#62402d" d="M436 393L504 364L578 410L653 420L725 409L797 367L871 399"/>
    {people.map(({x,y,r,color,hair},i)=><g key={x} transform={`translate(${x} ${y})`} stroke="#573824">
      <path d={`M0 ${r}L0 ${469-y}M-29 ${507-y}L0 ${462-y}L32 ${507-y}`}/>
      <path d={i===0?'M-23 45L21 43L27 129L-23 133Z':`M0 ${r+8}L46 ${469-y}L-43 ${468-y}Z`} fill={color} stroke={color}/>
      <circle r={r} fill="#f7cf9e" strokeWidth="4"/>
      <path d="M-11 -4v2M10 -4v2M-10 8Q0 19 11 7" strokeWidth="4"/>
      <path d={i===0?'M-29 -6Q-25 -37 0 -29L14 -34L31 -9M-9 5L0 3L10 5':'M-44 27Q-29 17 -29 -5Q-16 -46 15 -24Q29 -18 31 6L46 32'} stroke={hair} strokeWidth="10"/>
    </g>)}
  </svg>;
}

export function Paper({kind,progress}:{kind:string;progress:number}){
  const fresh=kind==='drawing', folded=kind==='folded';
  const width=folded?644:1290;
  const zoom=kind==='reverse'?1.06-progress*.06:1+progress*.055;
  return <AbsoluteFill style={{alignItems:'center',justifyContent:'center',background:fresh?'#3826189c':'transparent'}}>
    <div style={{position:'relative',width,height:width*.646,transform:`rotate(-4deg) scale(${zoom})`,
      background:fresh?'#fff5dc':'radial-gradient(ellipse at 42% 42%,#fae7bc,#e8ca90 78%,#c1975a)',
      boxShadow:'0 4px 0 #b18f58, 0 19px 47px #1f0f09ae, inset 0 0 60px #9d662735'}}>
      {(fresh||kind==='aged')&&<Crayon/>}
      {kind==='thanks'&&<svg viewBox="0 0 960 620" width="100%" height="100%">
        <path d="M225 266C175 211 135 364 226 339 M256 350L259 256L319 259L315 346 M344 343L377 249L406 346 M361 312L393 310 M491 268C432 206 395 369 491 340 M522 254L524 347L588 254L586 341 M677 261L615 263L619 348C705 353 696 288 621 303 M751 253C699 253 697 356 752 346C799 339 797 249 751 253" fill="none" stroke="#395078" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round"/>
      </svg>}
      {!fresh&&!folded&&<AbsoluteFill style={{background:'linear-gradient(90deg,transparent 46%,#75462317 49.8%,#fff5d958 50%,transparent 53%),linear-gradient(transparent 46%,#51270118 49.7%,#fff6d854 50%,transparent 53%)'}}/>}
    </div>
  </AbsoluteFill>;
}
