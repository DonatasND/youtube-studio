import {useLayoutEffect, useRef} from 'react';
import {useVideoConfig} from 'remotion';

export const tau = Math.PI * 2;
export const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

type Ring = {
  x: number; y: number; radius: number; tilt: number; angle: number;
  hole: number; light: number; heat: number; alpha: number;
};
export type Shape = (u: number) => Ring;

export const blend = (a: Ring, b: Ring, t: number): Ring => {
  const result = {...a};
  for (const key of Object.keys(a) as (keyof Ring)[]) {
    result[key] += (b[key] - a[key]) * t;
  }
  return result;
};

const count = 112;

// Matching poses on either side of a cut keep the surface continuous.
export const wave = (u: number, phase: number): Ring => {
  const a = tau * (u - phase);
  return {
    x: (u - 0.5) * 1540, y: 207 * Math.sin(a) - 245 * (u - 0.5),
    radius: 198 + 66 * Math.cos(a - 0.8),
    tilt: 0.36 + 0.16 * Math.sin(a + 1.2), angle: 0.78 * Math.cos(a) - 0.18,
    hole: 0.68, light: 0.48 + 0.75 * Math.sin(a - 1),
    heat: ease((Math.cos(a + 0.6) - 0.48) * 2.5), alpha: 1,
  };
};

export const corona = (u: number, spin: number, petals: number): Ring => {
  const a = tau * u + spin;
  const ripple = Math.sin(6 * a - 3 * spin);
  const orbit = 302 + petals * 34 * ripple;
  return {
    x: orbit * Math.cos(a), y: orbit * Math.sin(a),
    radius: 171 + 23 * petals * Math.cos(6 * a - 3 * spin),
    angle: a + Math.PI / 2 + 0.46 * petals * ripple,
    tilt: 0.34 + 0.22 * petals * ripple, hole: 0.63,
    light: -a + 0.7 + 0.45 * ripple,
    heat: ease(0.35 + 0.9 * Math.cos(3 * a - spin)), alpha: 1,
  };
};

// Successive apertures projected along a curved optical axis.
export const tunnel = (u: number, travel: number, roll: number): Ring => {
  const z = Math.round((1 - u) * (count - 1)) + 1 - (travel % 1);
  const scale = 1 / (1 + 0.155 * z);
  const a = Math.log(1 + z * 0.15) * 2.7 + roll;
  const radius = 2920 * scale * (1 - ease((z - 38) / 76) * 0.96);
  const bend = 300 * Math.sin(a * 0.68);
  return {
    x: bend * Math.cos(a) + 170 * Math.sin(roll),
    y: bend * Math.sin(a) * 0.7 + 90 * Math.cos(roll),
    radius, angle: a, tilt: 0.8 + 0.09 * Math.cos(a * 2),
    hole: 0.80, light: a * 0.5 - roll,
    heat: ease(0.22 + Math.sin(2.7 * a - roll * 2) * 0.94),
    alpha: ease((count - z) / 12),
  };
};

const cool = ['081231','183a89','427bfa','9ce6ff','385fd8','192584','100f42','3434a0','7bb6ff','e0fbff','4072ec','101744'];
const warm = ['46152b','c93420','ff6828','fff2be','ff983c','fb4213','a11925','fd4216','ff9d42','fff5ce','ff7331','771631'];
const stops = [0,0.12,0.23,0.29,0.34,0.46,0.59,0.7,0.8,0.84,0.89,1];
const colors = cool.map((hex, i) => [hex, warm[i]].map(value =>
  [0,2,4].map(offset => parseInt(value.slice(offset,offset+2),16))));

function draw(ctx: CanvasRenderingContext2D, ring: Ring) {
  const {x, y, angle, tilt, radius: r, light, heat, hole, alpha} = ring;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(tilt, 1);
  const dx = r * Math.cos(light), dy = r * Math.sin(light);
  const surface = ctx.createLinearGradient(-dx,-dy,dx,dy);
  colors.forEach(([blue, red], i) => {
    const rgb = blue.map((v,k) => Math.round(v + (red[k] - v) * heat));
    surface.addColorStop(stops[i], 'rgb(' + rgb.join(',') + ')');
  });
  const outline = (size: number, color: string, width: number) => {
    ctx.beginPath();
    ctx.arc(0,0,size,0,tau);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  ctx.beginPath();
  ctx.arc(0,0,r,0,tau);
  ctx.moveTo(r * hole,0);
  ctx.arc(0,0,r * hole,0,tau,true);
  ctx.fillStyle = surface;
  ctx.fill('evenodd');
  const edge = Math.min(3.5, r * 0.011);
  outline(r, '#05051caa', edge * 1.7);
  outline(r - edge, '#fff7e596', edge * 0.62);
  outline(r * hole + edge, '#080820bc', edge * 1.8);
  outline(r * hole + 2 * edge, '#f6fcff88', edge * 0.45);
  ctx.restore();
}

export const Lacquer = ({shape, zoom = 1, turn = 0}: {shape: Shape; zoom?: number; turn?: number}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const {width, height} = useVideoConfig();
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.setTransform(1,0,0,1,0,0);
    const field = ctx.createRadialGradient(790,430,0,960,540,1120);
    field.addColorStop(0, '#202249');
    field.addColorStop(0.65, '#0b0d24');
    field.addColorStop(1, '#040511');
    ctx.fillStyle = field;
    ctx.fillRect(0,0,width,height);
    ctx.translate(width/2,height/2);
    ctx.scale(zoom,zoom);
    ctx.rotate(turn);
    for (let i = 0; i < count; i++) draw(ctx, shape(i / (count - 1)));
  }, [shape, zoom, turn, width, height]);
  return <canvas ref={ref} width={width} height={height} />;
};
