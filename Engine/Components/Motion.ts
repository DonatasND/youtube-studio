import {Easing, interpolate} from 'remotion';

const easing = {
  linear: Easing.linear, in: Easing.in(Easing.quad),
  out: Easing.out(Easing.quad), smooth: Easing.inOut(Easing.sin),
};
export function track(frame: number, frames: number[], values: number[], curve: keyof typeof easing = 'smooth') {
  return interpolate(frame,frames,values,{
    easing: easing[curve], extrapolateLeft:'clamp', extrapolateRight:'clamp',
  });
}

export function blink(frame: number, closed: number) {
  return track(frame,[closed-3,closed,closed+1,closed+5],[0,1,1,0]);
}

export type Point = {x:number; y:number};
export type Transform = Point & {rotation?:number; scale?:number; opacity?:number};
const origin = {x:0,y:0};

// Локальная точка pivot попадает точно в (x,y). Масштаб равномерный.
export function attach(parent: Transform, local: Transform, pivot: Point = origin): Required<Transform> {
  const rad = (parent.rotation ?? 0)*Math.PI/180;
  const s = parent.scale ?? 1;
  const x = (local.x-pivot.x)*s, y = (local.y-pivot.y)*s;
  return {
    x: parent.x+x*Math.cos(rad)-y*Math.sin(rad),
    y: parent.y+x*Math.sin(rad)+y*Math.cos(rad),
    rotation: (parent.rotation ?? 0)+(local.rotation ?? 0),
    scale: s*(local.scale ?? 1),
    opacity: (parent.opacity ?? 1)*(local.opacity ?? 1),
  };
}

// Замораживаем мировую позу в момент разрыва связи независимо от порядка кадров.
export function attachment<T extends Transform>(frame: number, from: number, until: number, sample: (frame:number)=>T) {
  return sample(Math.max(from,Math.min(until,frame)));
}

export function place(g:CanvasRenderingContext2D, pose:Transform, pivot:Point=origin) {
  g.translate(pose.x,pose.y);
  g.rotate((pose.rotation ?? 0)*Math.PI/180);
  g.scale(pose.scale ?? 1,pose.scale ?? 1);
  g.translate(-pivot.x,-pivot.y);
  g.globalAlpha *= pose.opacity ?? 1;
}

// В плоскости дороги ось Y направлена вдаль. Знак нормали меняется при встречном движении.
export function lanePose(axis:Transform, width:number, side:'right'|'left'='right', reverse=false) {
  const offset=(side==='right' ? -1 : 1)*(reverse ? -1 : 1)*width/2;
  return attach(axis,{x:0,y:offset,rotation:reverse ? 180 : 0});
}

// Кубическая кривая в плоскости опоры. Ориентация следует касательной.
export function followPath([a,b,c,d]:readonly [Point,Point,Point,Point], progress:number) {
  const t = Math.max(0,Math.min(progress,1)), u = 1-t;
  const axis = (k:keyof Point) => u**3*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t**3*d[k];
  const tangent = (k:keyof Point) => u*u*(b[k]-a[k])+2*u*t*(c[k]-b[k])+t*t*(d[k]-c[k]);
  return {x:axis('x'), y:axis('y'), rotation:Math.atan2(tangent('y'),tangent('x'))*180/Math.PI};
}
