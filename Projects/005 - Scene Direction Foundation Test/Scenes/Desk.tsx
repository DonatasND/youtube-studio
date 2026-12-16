import type {Context} from '../../../Engine/Components/Character';
import {place,type Transform} from '../../../Engine/Components/Motion';
import {contactShadow} from '../../../Engine/Components/Scene';

const paper={width:166,height:110};
const pivot={x:14,y:68};

export function photo(g:Context, pose:Transform) {
  place(g,pose,pivot);
  g.lineWidth=1.6;
  g.fillStyle='#ffedc5';g.strokeStyle='#493121';
  g.fillRect(0,0,paper.width,paper.height);
  g.strokeRect(0,0,paper.width,paper.height);
  const sky=g.createLinearGradient(0,6,0,81);
  sky.addColorStop(0,'#27475c');sky.addColorStop(.82,'#e7b577');sky.addColorStop(1,'#ffe5ae');
  g.fillStyle=sky;g.fillRect(6,6,154,73);
  g.fillStyle='#ffe9ba';g.beginPath();g.arc(47,45,15,0,7);g.fill();
  g.fillStyle='#476273';g.fillRect(6,76,154,17);
  const fill=(d:string,c:string)=>{g.fillStyle=c;g.fill(new Path2D(d))};
  fill('M6 38 L29 37 L46 40 H6 M64 52 L96 48 L130 51Z','#ffdeae99');
  fill('M37 93L65 86L78 78L88 77L101 68L123 68L146 58L160 60V93Z','#263a40');
  fill('M102 70L106 31H118L122 70Z','#ffe4b2');
  fill('M113 32H118L122 70H114Z','#bc8b64');
  fill('M104 32V22L112 15L120 22V32H123V35H101V32Z M109 45H112V51H109Z','#442e28');
  fill('M106 24H118V30H106Z M106 24L12 8L10 19L106 29Z','#fff2c3');
  fill('M31 32q4 -3 7 0q3 -4 9 -3q-6 1 -9 5Z M51 25q3 -2 5 0q2 -3 7 -2q-5 1 -7 4Z','#342720');
  g.fillStyle='#ffe4b2a1';
  for(let i=0;i<18;i++) g.fillRect(9+i*19%39,77+i*7%15,3+i%9,.65);
  g.fillStyle='#af7140';g.fillRect(117,101,39,1);
}

export function Desk({dock,lift}:{dock:Required<Transform>;lift:number}) {
  const x=dock.x+69, base=dock.y+(paper.height-pivot.y)*dock.scale;
  return <>
    <div style={contactShadow({x:1150,y:936},920,155,.53)}/>
    {[945,1520].map(x=><div key={x} style={contactShadow({x,y:986},139,31,.96)}/>)}
    <svg width="1920" height="1080" style={{position:'absolute'}}>
      <defs>
        <linearGradient id="oak" x2="0" y2="1">
          <stop stopColor="#e9a658"/><stop offset="1" stopColor="#9b4e23"/>
        </linearGradient>
        <linearGradient id="brass">
          <stop stopColor="#603617"/><stop offset=".74" stopColor="#ffd485"/><stop offset="1" stopColor="#be762b"/>
        </linearGradient>
      </defs>
      <g stroke="#32170e" strokeWidth="4" strokeLinejoin="round" fill="#653119">
        {[979,1472].map(x=><rect key={x} x={x} y="619" width="39" height="265" fill="#371e12"/>)}
        {[945,1520].map(x=><g key={x} transform={`translate(${x} 676)`}>
          <path d="M-25 0 H25 L22 97 Q30 112 18 123 L14 295 Q22 309 11 310 H-11 Q-22 309 -14 295 L-18 123 Q-30 112 -22 97Z"/>
          <path d="M12 13H23L13 291H6Z" fill="#a45729" stroke="none"/>
          <path d="M-23 95H23M-18 123H18"/>
        </g>)}
        <rect x="917" y="660" width="632" height="93" rx="4" fill="#492012"/>
        {[976,1242].map(x=><g key={x}>
          <rect x={x} y="684" width="248" height="55" rx="4" fill="#844021"/>
          <path d={`M${x+4} 736v-49h239`} stroke="#b86936" fill="none" strokeWidth="2"/>
          <circle cx={x+124} cy="713" r="13" fill="url(#brass)"/>
        </g>)}
        <rect x="894" y="644" width="680" height="31" rx="4"/>
        <path d="M894 650L941 572H1499L1574 650Z" fill="url(#oak)"/>
        {Array.from({length:44},(_,i)=><path key={i} stroke="#602d1670" strokeWidth="1.3"
          d={`M${953+i*47%420} ${578+i*23%68}q28 -2 ${70+i*59%106} 0`}/>)}
        <path d="M898 654H1570M901 667H1567" stroke="#dc8d45" strokeWidth="3"/>
        <ellipse cx="1350" cy="621" rx="154" ry="12" stroke="none" fill="#431d1199"/>
        {[0,1,2].map(i=><g key={i} transform={`translate(${1285+i*12} ${591-i*27})`}>
          <path d="M0 0L17 -14H185L201 12L181 28H0Z" fill={i===1?'#8f4325':'#234544'}/>
          <path d="M10 6H178V22H10Z" fill="#dbb27f" strokeWidth="2"/>
          <path d="M20 13H176M14 18H156" strokeWidth="1" stroke="#90613f"/>
        </g>)}
        <ellipse cx={x-14} cy="610" rx="81" ry="8" fill="#52200ba0" stroke="none"/>
        <rect x={x-8} y={base-26} width="16" height={632-base} fill="url(#brass)" strokeWidth="2"/>
        <path d={`M${x-39} 609q2 -12 32 -14h14q30 2 32 14Z`} fill="url(#brass)" strokeWidth="2"/>
        <rect x={x-41} y={base} width="82" height="8" rx="2" fill="url(#brass)" strokeWidth="2"/>
        <rect x={x-41} y={base} width="82" height="5" fill="#391908" stroke="none" opacity={Math.max(0,.82-lift/18)}/>
      </g>
    </svg>
  </>;
}
