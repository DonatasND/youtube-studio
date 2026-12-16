import {attach, followPath, track, type Point} from '../../../Engine/Components/Motion';

// Диагностический вид сверху. Плоскость размечена в единицах дороги.
const route = [{x:-660,y:150},{x:720,y:350},{x:-550,y:980},{x:1270,y:1690}] as const;
export const roadPose = (t:number)=>followPath(route,t);
export function project(p:Point) {
  const scale=900/(900+p.y);
  return {x:960+p.x*scale, y:96+870*scale, scale};
}
export const wheels = [-94,94].flatMap(x=>[-74,74].map(y=>({x,y})));
const strip = [
  attach(roadPose(0),{x:-900,y:0}),
  ...Array.from({length:121},(_,i)=>roadPose(i/120)),
  attach(roadPose(1),{x:2200,y:0}),
];
const point = (p:Point)=>{
  const q=project(p);
  return q.x+','+q.y;
};
function ribbon(offset:number,width:number) {
  const side=(y:number)=>strip.map(p=>point(attach(p,{x:0,y})));
  return [...side(offset-width/2),...side(offset+width/2).reverse()].join(' ');
}

export function Road({frame}:{frame:number}) {
  const car=roadPose(track(frame,[6,164],[0,1]));
  const shape=(pairs:number[][])=>pairs.map(([x,y])=>point(attach(car,{x,y}))).join(' ');
  const box=(x:number,y:number,w:number,h:number)=>shape([[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]]);
  const body=(l:number,w:number)=>shape([[-l+15,-w],[l-32,-w],[l,-w+22],[l,w-22],[l-32,w],[-l+15,w],[-l,w-16],[-l,-w+16]]);
  return <svg width="1920" height="980" style={{position:'absolute',top:0}}>
    {Array.from({length:25},(_,i)=> <g key={i} stroke="#cbd1cd" strokeWidth="1.5">
      <polyline fill="none" points={[-300,2400].map(y=>point({x:200*(i-12),y})).join(' ')}/>
      <polyline fill="none" points={[-4000,4000].map(x=>point({x,y:i*100})).join(' ')}/>
    </g>)}
    <polygon points={ribbon(0,420)} fill="#596770"/>
    {[-181,181].map(y=><polygon key={y} points={ribbon(y,6)} fill="#e1e6e3"/>)}
    <polyline points={strip.map(point).join(' ')} stroke="#90d5bb" strokeWidth={4} strokeDasharray="16 14" fill="none"/>
    <polygon points={body(164,87)} fill="#10191c" opacity=".34"/>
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
    <text x="78" y="106" fill="#243540" fontFamily="Arial" fontSize="34" fontWeight="bold">Дорожная плоскость</text>
    <text x="78" y="159" fill="#42596a" fontFamily="Arial" fontSize="29">Масштаб {project(car).scale.toFixed(2)}　 Курс {car.rotation.toFixed(1)}°</text>
  </svg>;
}
