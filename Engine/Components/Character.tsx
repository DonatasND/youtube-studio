import {useLayoutEffect, useRef} from 'react';
import {cancelRender, continueRender, delayRender, useVideoConfig} from 'remotion';

export type Context = CanvasRenderingContext2D;
export type Artwork = HTMLCanvasElement;
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));

export function joint(g: Context, x: number, y: number, degrees: number, draw: () => void) {
  g.save();
  g.translate(x, y);
  g.rotate(degrees * Math.PI / 180);
  g.translate(-x, -y);
  draw();
  g.restore();
}

export function masked(g: Context, outline: string, draw: () => void) {
  g.save();
  g.clip(new Path2D(outline));
  draw();
  g.restore();
}

type Model<State> = {
  id: string;
  load: () => Promise<readonly Artwork[]>;
  draw: (g: Context, images: readonly Artwork[], state: State) => void;
};

// Подготовка неизменяемых исходников один раз на вкладку рендера.
export function defineCharacter<State>(
  id: string,
  sources: readonly string[],
  draw: Model<State>['draw'],
  prepare?: (image: Artwork, index: number) => void,
): Model<State> {
  let pending: Promise<Artwork[]> | undefined;
  const load = () => pending ??= Promise.all(sources.map(async (src, index) => {
    const source = new Image();
    source.src = src;
    await source.decode();
    const image = document.createElement('canvas');
    image.width = source.naturalWidth;
    image.height = source.naturalHeight;
    image.getContext('2d')!.drawImage(source, 0, 0);
    prepare?.(image, index);
    return image;
  }));
  return {id, load, draw};
}

type Props<S> = {model: Model<S>; state: NoInfer<S>; x: number; y: number; scale: number};

export function Character<S>({model, state, x, y, scale}: Props<S>) {
  const ref = useRef<HTMLCanvasElement>(null);
  const {width, height} = useVideoConfig();
  useLayoutEffect(() => {
    const handle = delayRender(model.id);
    let active = true;
    model.load().then(images => {
      if (!active) return;
      const g = ref.current!.getContext('2d')!;
      g.clearRect(0, 0, width, height);
      g.save();
      try {
        g.imageSmoothingQuality = 'high';
        g.translate(x, y);
        g.scale(scale, scale);
        model.draw(g, images, state);
      } finally {
        g.restore();
      }
      active = false;
      continueRender(handle);
    }).catch(cancelRender);
    return () => {
      if (active) continueRender(handle);
      active = false;
    };
  }, [model, state, x, y, scale, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0}} />;
}
