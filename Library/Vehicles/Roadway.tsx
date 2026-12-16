import {attach, type Point, type Transform} from '../../Engine/Components/Motion';

export const wheels = [-94,94].flatMap(x=>[-74,74].map(y=>({x,y})));

export function Roadway({strip,car,project,sideView}:{
  strip:Transform[];car:Transform;project:(p:Point)=>Point;sideView?:boolean;
}) {
  const point = (p:Point)=>{
    const q=project(p);
    return q.x+','+q.y;
  };
  function ribbon(offset:number,width:number) {
    const side=(y:number)=>strip.map(p=>point(attach(p,{x:0,y})));
    return [...side(offset-width/2),...side(offset+width/2).reverse()].join(' ');
  }
  const shape=(pairs:number[][])=>pairs.map(([x,y])=>point(attach(car,{x,y}))).join(' ');
  const box=(x:number,y:number,w:number,h:number)=>shape([[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]]);
  const body=(l:number,w:number)=>shape([[-l+15,-w],[l-32,-w],[l,-w+22],[l,w-22],[l-32,w],[-l+15,w],[-l,w-16],[-l,-w+16]]);
  return <g>
    <polygon points={ribbon(0,444)} fill="#422916" opacity=".58"/>
    <polygon points={ribbon(0,420)} fill="#665e5b"/>
    {[-181,181].map(y=><polygon key={y} points={ribbon(y,6)} fill="#e1e6e3"/>)}
    <polyline points={strip.map(point).join(' ')} stroke="#f6d79d" strokeWidth={4} strokeDasharray="16 14" fill="none"/>
    <polygon points={body(164,87)} fill="#10191c" opacity=".55"/>
    {sideView ? <SideView car={car} project={project}/> : <>
    {wheels.map(({x,y})=><polygon key={x+','+y} points={box(x,y,31,11)} fill="#101820"/>)}
    <polygon points={body(157,72)} fill="#d87932" stroke="#382d26" strokeWidth={3}/>
    <polygon points={body(145,66)} fill="#ffb452"/>
    <polygon points={shape([[-106,-56],[71,-56],[105,-46],[105,46],[71,56],[-106,56]])} fill="#253945"/>
    {[-1,1].map(s=><polygon key={s} points={shape([[-82,49*s],[64,48*s],[70,58*s],[-88,58*s]])} fill="#668392"/>)}
    <polygon points={box(-9,0,66,47)} fill="#ef9340"/>
    <polygon points={box(-10,0,59,39)} fill="#ffb555"/>
    {[-1,1].map(s=><g key={s}>
      <polygon points={box(143,43*s,6,14)} fill="#fffadc"/>
      <polygon points={box(-151,43*s,5,12)} fill="#b73321"/>
      <polygon points={box(61,74*s,9,8)} fill="#253945"/>
    </g>)}
    <polygon points={shape([[75,-41],[92,-36],[92,35],[85,36]])} fill="#8fb9c2" opacity=".57"/>
    <polyline points={shape([[119,-44],[131,-39],[131,39],[119,44]])} stroke="#b65c21" strokeWidth="2" fill="none"/>
    </>}
  </g>;
}

// Боковой рисунок для проезда слева направо. Обе ступицы следуют проекции
// ближней пары колёс, вертикаль кузова сохраняется при изменении курса.
function SideView({car,project}:{car:Transform;project:(p:Point)=>Point}) {
  const [a,b]=wheels.filter(w=>w.y<0).map(w=>project(attach(car,w)));
  const u=(b.x-a.x)/188, v=(b.y-a.y)/188;
  const h=Math.hypot(u,v);
  return <g transform={`matrix(${u} ${v} 0 ${h} ${a.x+94*u} ${a.y+94*v})`}
    stroke="#321e19" strokeWidth="3" strokeLinejoin="round">
    <path d="M-154 -21L-157 -62L-120 -108Q-109 -116 -90 -116H24Q41 -116 55 -104L91 -70L141 -60Q156 -57 156 -21Z" fill="#db6629"/>
    <path d="M-151 -64L-121 -106Q-114 -114 -89 -114H31L59 -100L91 -70Z" fill="#ffb553"/>
    <path d="M-133 -70L-106 -104H-51V-70Z M-42 -104H22L32 -70H-42Z M32 -104L49 -98L79 -70H43Z" fill="#253b48"/>
    <path d="M-102 -100H-68L-100 -75H-119ZM-20 -100H18L-29 -74H-37Z" stroke="none" fill="#637c83"/>
    <path d="M-151 -58H103L144 -54M-41 -57H-24M43 -59L50 -31H-43V-59" stroke="#883512" fill="none"/>
    <path d="M-154 -50H-140V-37H-154Z" fill="#a73218"/>
    <path d="M138 -52H153V-40H138Z" fill="#fff5b4"/>
    <path d="M-157 -28H157V-19H-157Z" fill="#b9ac91"/>
    {[-94,94].map(x=><g key={x}>
      <circle cx={x} cy="-25" r="24" fill="#212124" strokeWidth="2"/>
      <circle cx={x} cy="-25" r="13" fill="#a9957b"/>
      <circle cx={x} cy="-25" r="5" fill="#534138"/>
    </g>)}
  </g>;
}
