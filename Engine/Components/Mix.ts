export type Bus='speech'|'music'|'ambience'|'sfx';
type Span={from:number;duration:number};
export type Cue=Span & {
  name:string;src:string;bus:Bus;trim?:number;gain:number;fadeIn?:number;fadeOut?:number;
  // Relative seconds in the original source, e.g. Alignment.json timing.words.
  speech?:readonly {start:number;end:number}[];
  duck?:false | {floor:number;attack:number;release:number;hold?:number};
  automate?:(frame:number)=>number;
};
export type Levels=Partial<Record<Bus,number>>;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function ramp(n:number,length:number) {
  if(length<=0) return 1;
  const t=clamp(n/length);
  return t*t*(3-2*t);
}

// All spans are half-open. Each edit maps its own source window to the film.
export function speechWindows(cues:readonly Cue[],fps:number):Span[] {
  return cues.flatMap(c=>{
    if(c.bus!=='speech' || !c.gain) return [];
    if(!c.speech) return [{from:c.from,duration:c.duration}];
    const start=c.from-(c.trim??0);
    return c.speech.flatMap(w=>{
      const from=Math.max(c.from,start+Math.floor(w.start*fps));
      const end=Math.min(c.from+c.duration,start+Math.ceil(w.end*fps));
      return end>from?[{from,duration:end-from}]:[];
    });
  });
}

export function gainAt(c:Cue,frame:number,windows:readonly Span[],levels:Levels={}) {
  const local=frame-c.from;
  if(local<0 || local>=c.duration) return 0;
  const fade=ramp(local,c.fadeIn??0)*ramp(c.duration-1-local,c.fadeOut??0);
  const d=c.duck;
  let attenuation=1;
  if(d && c.bus==='music' && levels.speech!==0) {
    for(const {from,duration} of windows) {
      const end=from+duration+(d.hold??0);
      if(frame<from-d.attack || frame>=end+d.release) continue;
      const depth=frame<from?ramp(frame-from+d.attack,d.attack):
        frame<end?1:1-ramp(frame-end,d.release);
      // Overlaps cannot multiply attenuation or pump between adjacent words.
      attenuation=Math.min(attenuation,1-depth*(1-clamp(d.floor)));
    }
  }
  return clamp(c.gain*(levels[c.bus]??1)*fade*attenuation*(c.automate?.(frame)??1));
}
