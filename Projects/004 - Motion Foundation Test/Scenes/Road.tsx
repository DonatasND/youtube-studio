import {Roadway} from '../../../Library/Vehicles/Roadway';
import {lanePose, attach, followPath, track, type Point} from '../../../Engine/Components/Motion';

// Диагностический вид сверху. Плоскость размечена в единицах дороги.
const route = [{x:-660,y:150},{x:720,y:350},{x:-550,y:980},{x:1270,y:1690}] as const;
export const roadPose = (t:number)=>followPath(route,t);
export function project(p:Point) {
  const scale=900/(900+p.y);
  return {x:960+p.x*scale, y:96+870*scale, scale};
}
const strip = [
  attach(roadPose(0),{x:-900,y:0}),
  ...Array.from({length:121},(_,i)=>roadPose(i/120)),
  attach(roadPose(1),{x:2200,y:0}),
];
export function Road({frame}:{frame:number}) {
  const car={...lanePose(roadPose(track(frame,[6,164],[0,1])),181),scale:.67};
  const point=(p:Point)=>{const q=project(p);return q.x+','+q.y};
  return <svg width="1920" height="980" style={{position:'absolute',top:0}}>
    {Array.from({length:25},(_,i)=> <g key={i} stroke="#cbd1cd" strokeWidth="1.5">
      <polyline fill="none" points={[-300,2400].map(y=>point({x:200*(i-12),y})).join(' ')}/>
      <polyline fill="none" points={[-4000,4000].map(x=>point({x,y:i*100})).join(' ')}/>
    </g>)}
    <Roadway strip={strip} car={car} project={project}/>
    <text x="78" y="106" fill="#243540" fontFamily="Arial" fontSize="34" fontWeight="bold">Дорожная плоскость</text>
    <text x="78" y="159" fill="#42596a" fontFamily="Arial" fontSize="29">Масштаб {project(car).scale.toFixed(2)}　 Курс {car.rotation.toFixed(1)}°</text>
  </svg>;
}
