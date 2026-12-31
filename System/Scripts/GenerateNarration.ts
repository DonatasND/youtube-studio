import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {constants, copyFileSync, readdirSync, existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {parseEnv, isDeepStrictEqual} from 'node:util';

class Stop extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Stop(message);
}
const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');
const read = (file: string) => new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(readFileSync(file));
const integer = (x: number) => Number.isSafeInteger(x) && x >= 0;
const positive = (x: number) => Number.isFinite(x) && x > 0;
const unit = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;
const identifier = (x: string) => typeof x === 'string' && /^[a-zA-Z0-9_-]+$/.test(x);

type Settings = {
  provider: string; voiceId: string; modelId: string; language: string; outputFormat: string;
  stability: number; similarityBoost: number;
};
type Quote = {
  tier: string; modelId: string; creditsPerCharacter: number; modelMultiplier: number;
  voiceMultiplier: number;
};
type Turn = {speaker:string; settings:Settings; start:number; end:number; scriptStart:number};

// A role either owns one voice or explicitly shares another role's voice.
function dialogue(script:string, speakers:any, defaults:Settings, maxVoices:number) {
  const turns:Turn[]=[];
  if(speakers===undefined) {
    check(!/^\s*[\[［]/m.test(script),'Для меток нужны speakers');
    return {text:script,turns};
  }
  check(speakers && typeof speakers==='object' && !Array.isArray(speakers) && integer(maxVoices) && maxVoices>0,
    'Проверьте speakers и maxVoices');
  const owners=new Set<string>(), cast=new Map<string,Settings>(), labels=new Set<string>();
  for(const [key,v] of Object.entries<any>(speakers)) {
    const visual=key.replaceAll('0','O').replace(/[1L]/g,'I').replaceAll('5','S').replaceAll('8','B');
    check(/^[A-Z][A-Z0-9_]*$/.test(key) && !labels.has(visual),'Некорректные или похожие ID говорящих');
    labels.add(visual);
    check(v && typeof v==='object' && !Array.isArray(v) &&
      Object.keys(v).every(k=>['voiceId','sameAs','stability','similarityBoost'].includes(k)), 'Проверьте speakers.'+key);
    const {voiceId,sameAs,stability=defaults.stability,similarityBoost=defaults.similarityBoost}=v;
    const shared=sameAs!==undefined;
    const id=shared ? speakers[sameAs]?.voiceId : voiceId;
    check(identifier(id) && unit(stability) && unit(similarityBoost) &&
      (shared ? typeof sameAs==='string' && voiceId===undefined && Object.hasOwn(speakers,sameAs) : !owners.has(id)),
      'Неверное назначение или неявное повторение голоса '+key);
    if(!shared) owners.add(id);
    cast.set(key,{...defaults,voiceId:id,stability,similarityBoost});
  }
  const tags=[...script.matchAll(/^\[([A-Z][A-Z0-9_]*)\][ \t]*\r?\n/gm)];
  check(tags.length && !script.slice(0,tags[0].index).trim(),'Ожидается [ID] на отдельной строке');
  let text='';
  for(const [i,tag] of tags.entries()) {
    const speaker=tag[1], settings=cast.get(speaker);
    const from=tag.index!+tag[0].length;
    const raw=script.slice(from,tags[i+1]?.index), body=raw.trim();
    check(settings && /\p{L}/u.test(body) && !/[\[\]［］]/u.test(body),'Неизвестный говорящий, пустая реплика или неверная метка у '+speaker);
    if(i) text+='\n\n';
    turns.push({speaker,settings,start:text.length,end:text.length+body.length,scriptStart:from+raw.indexOf(body)});
    text+=body;
  }
  check(new Set(turns.map(t=>t.settings.voiceId)).size<=maxVoices,'Превышен лимит голосов');
  return {text,turns};
}

function inputs(dir: string) {
  const project = JSON.parse(read(join(dir, 'Project.json')));
  const n = project?.narration;
  check(n && (!project.audio || project.audio === 'Audio/Narration.mp3'), 'Проверьте narration и audio в Project.json');
  const {provider, voiceId, modelId, language, outputFormat, stability, similarityBoost,
    quote, approvedBudget, speakers, maxVoices=5, segmented = speakers!==undefined, mastering, muteTailMs, ...extra} = n;
  check(mastering===undefined || (segmented && typeof mastering==='boolean'),'mastering требует сегментную сборку');
  check(typeof segmented === "boolean" && !Object.keys(extra).length && provider === 'elevenlabs' && (identifier(voiceId) || (voiceId===undefined && speakers!==undefined && segmented)) &&
    identifier(modelId) && typeof language === 'string' && /^[a-z]{2}$/.test(language) &&
    ['mp3_44100_192','mp3_44100_128','mp3_44100_96','mp3_44100_64','mp3_44100_32','mp3_22050_32'].includes(outputFormat)
    && unit(stability) && unit(similarityBoost), 'Недопустимые параметры narration');
  check(approvedBudget === undefined || integer(approvedBudget), 'Некорректный approvedBudget');
  const settings: Settings = {provider, voiceId, modelId, language, outputFormat, stability, similarityBoost};
  const script = read(join(dir, 'Script.md'));
  check(speakers===undefined || (segmented && voiceId===undefined),'В режиме speakers укажите голоса только в ролях');
  const {text,turns}=dialogue(script,speakers,settings,maxVoices);
  if(turns.length) settings.voiceId=turns[0].settings.voiceId;
  check(/\p{L}/u.test(text) && !/[\u0000-\u0008\u000b-\u001f\ufeff]/u.test(script.replaceAll('\r\n','\n'))
    && !/^\s*(?:#{1,6}\s|```|---$)/m.test(text), 'Нужен чистый текст Script.md без заголовков и служебных символов');
  check(muteTailMs===undefined || (segmented && muteTailMs && typeof muteTailMs==='object' && !Array.isArray(muteTailMs) &&
    Object.entries(muteTailMs).every(([key,ms])=>/^[a-f0-9]{64}$/.test(key) && typeof ms==='number' && integer(ms) && ms>0 && ms<=150)),
    'Проверьте muteTailMs');
  const mixHash = (muteTailMs?:unknown)=>sha(JSON.stringify({text, settings, ...(segmented ? {segmented,muteTailMs,...(turns.length?{turns,script}: {})} : {}), endpoint: 'v1/with-timestamps'}));
  const hash=mixHash(muteTailMs);
  return {text, turns, settings, hash, unmixedHash:muteTailMs?mixHash():hash, segmented, mastering:mastering as boolean|undefined,
    muteTailMs:muteTailMs as Record<string,number>|undefined, quote: quote as Quote, approvedBudget: approvedBudget as number | undefined};
}
type Input = ReturnType<typeof inputs>;

type Raw = {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]};
export function timing(raw: Raw, duration: number, silentTail:(end:number)=>boolean) {
  const {characters: chars, character_start_times_seconds: starts, character_end_times_seconds: ends} = raw;
  check(Array.isArray(chars) && chars.length && Array.isArray(starts) && Array.isArray(ends) &&
    starts.length === chars.length && ends.length === chars.length, 'Неполная разметка');
  const offsets = new Map<number, number>();
  let offset = 0;
  for (let i = 0; i < chars.length; i++) {
    const a = starts[i], b = ends[i];
    check(typeof chars[i] === 'string' && [...chars[i]].length === 1 && Number.isFinite(a) && Number.isFinite(b)
      && a >= (ends[i-1] ?? 0) && b >= a && b <= duration + 0.1, 'Повреждены интервалы разметки');
    offsets.set(offset, i);
    offset += chars[i].length;
  }
  offsets.set(offset, chars.length);
  const delta = ends[ends.length-1] - duration;
  check(chars.join('').trim() && (ends[ends.length-1]>=duration-0.1 || silentTail(ends[ends.length-1])),
    'Длительность расходится с метками более чем на 100 мс');
  return {text: chars.join(''), starts, ends, offsets, delta};
}

// EL-012. Only a reviewed, complete recording with one overlong final punctuation interval.
export function reviewedEnding(script:string, tracks:[Raw,Raw], duration:number, pcm:Buffer, rate:number,
    audioHash:string, reviewed:string, heardDecay=false):[Raw,Raw] {
  const limit=Math.min(duration,pcm.length/2/rate);
  check(/^[a-f0-9]{64}$/.test(reviewed) && reviewed===audioHash &&
    Math.abs(duration-pcm.length/2/rate)<=0.1 && limit>=0.05,'Не подтверждено окончание записи');
  let quiet=true;
  for(let i=pcm.length-2*Math.ceil(rate*0.05);i<pcm.length;i+=2)
    if(Math.abs(pcm.readInt16LE(i))>8) quiet=false;
  if(!quiet) {
    check(heardDecay && isDeepStrictEqual(tracks[0],tracks[1]) && limit>=0.08 &&
      tracks[0].character_start_times_seconds.at(-1)! <= limit-0.08+1e-9,
      'Нет тишины после последнего слова');
    // Four 20 ms windows wholly inside punctuation. Halve RMS down to the noise floor.
    let prior=Infinity;
    for(const [index,ceiling] of [256,32,8,8].entries()) {
      const from=pcm.length/2-Math.round(rate*(4-index)/50);
      const to=pcm.length/2-Math.round(rate*(3-index)/50);
      let energy=0,peak=0;
      for(let i=from;i<to;i++) {
        const value=pcm.readInt16LE(2*i);
        peak=Math.max(peak,Math.abs(value));
        energy+=value*value;
        if(index===1 && i>=pcm.length/2-Math.ceil(rate*0.05))
          check(Math.abs(value)<=16,'Повторный всплеск EL-012');
      }
      const rms=Math.sqrt(energy/(to-from));
      check(peak<=ceiling && (index>=2 || peak<=4*rms) &&
        (index===3 || rms<=prior/2),'Нет подтверждённого затухания EL-012');
      prior=rms;
    }
  }
  function derive(raw:Raw) {
    const {characters:c,character_start_times_seconds:s,character_end_times_seconds:e}=raw;
    const n=c.length-1;
    check(n>0 && s.length===n+1 && e.length===n+1 && c.join('')===script &&
      /^[.!?…]$/u.test(c[n]) && /[\p{L}\p{N}]/u.test(c[n-1]) &&
      Number.isFinite(e[n]) && e[n]>duration+0.1 && e[n]-s[n]<=0.45 &&
      e[n-1]<=s[n] && s[n]<limit,'Исключение для конечной пунктуации неприменимо');
    const copy={...raw,character_end_times_seconds:[...e.slice(0,n),limit]};
    timing(copy,duration,()=>false);
    return copy;
  }
  return [derive(tracks[0]),derive(tracks[1])];
}

// Silence starts at the first sample after the decay, not at the MP3 container boundary.
function silentPcmTail(pcm:Buffer, rate:number, duration:number, end:number) {
  const samples=pcm.length/2, nearest=Math.round(end*rate);
  // Preserve exact sample boundaries after converting samples to seconds and back.
  const from=nearest/rate===end ? nearest : Math.floor(end*rate);
  if(end<=0 || samples<=from || samples-from>rate*0.45 || Math.abs(duration-samples/rate)>0.1) return false;
  for(let i=from;i<samples;i++) if(Math.abs(pcm.readInt16LE(i*2))>8) return false;
  return true;
}

// EL-013: the reviewer locates the word boundary. PCM can only veto it and bound the decay.
export function reviewedTail(script:string, tracks:[Raw,Raw], duration:number, pcm:Buffer, rate:number,
    audioHash:string, reviewed:string, wordMs:number):[Raw,Raw] {
  const samples=pcm.length/2, word=wordMs/1000, cut=Math.floor(word*rate);
  const a=tracks[0], n=a.characters.length-1;
  const {ends,starts,text}=timing(a,duration,()=>true);
  check(/^[a-f0-9]{64}$/.test(reviewed) && reviewed===audioHash && isDeepStrictEqual(a,tracks[1]) &&
    text===script && n>0 && /^[.!?…]$/u.test(a.characters[n]) && /[\p{L}\p{N}]/u.test(a.characters[n-1]) &&
    starts[n]===ends[n-1] && ends[n]>starts[n] && ends[n-1]>starts[n-1] &&
    Number.isSafeInteger(wordMs) && ends[n]<word && word<Math.min(duration,samples/rate) &&
    Math.abs(duration-samples/rate)<=0.1 && ends[n]<duration-0.1 &&
    samples/rate-ends[n]<=0.45 && samples/rate-ends[n]>0.1,'Не подтверждена граница последнего слова');
  const level=(i:number)=>Math.abs(pcm.readInt16LE(i*2));
  let peak=0, end=cut;
  for(let i=Math.floor(ends[n]*rate);i<cut;i++) peak=Math.max(peak,level(i));
  // Only a soft, fading residue followed by sustained digital quiet.
  let ceiling=Math.min(512,peak/4);
  const block=Math.ceil(rate*0.02);
  for(let i=cut;i<samples;i+=block) {
    let high=0;
    for(let j=i;j<Math.min(i+block,samples);j++) {
      const value=level(j);
      if(value>8) end=j+1;
      high=Math.max(high,value);
    }
    check(high<=ceiling,'Неоднозначный звук после слова');
    ceiling=Math.max(8,high);
  }
  check(peak>104 && end>cut && samples-end>=rate*0.03 && end/rate<=duration,'Нет подтверждённого затухания');
  const copy={characters:[...a.characters],character_start_times_seconds:[...starts.slice(0,n),word],
    character_end_times_seconds:[...ends.slice(0,n-1),word,end/rate]};
  timing(copy,duration,last=>silentPcmTail(pcm,rate,duration,last));
  return [copy,structuredClone(copy)];
}

type Residual={run:string; receipt:string; samples:number; speechMs:number};
type Verified=Residual & {project:string; id:string; historyId:string; audioHash:string; replacement:boolean};

// A receipt identifies the reviewed tracks as well as the exact paid attempt.
function verifyReceipt(folder:string,entry:any) {
  const v:Verified=entry.residual;
  const path=join(folder,'Receipts',(v.replacement?'EL-015-':'EL-014-')+v.run+'-'+v.id+'.json');
  const raw=checkedEntry(path);
  const {timing,residual,replacement,review,...paid}=entry;
  check(v.project===review.project && v.run===entry.run && v.id===entry.id &&
    v.historyId===entry.historyId && v.audioHash===entry.audioHash &&
    sha(readFileSync(path))===v.receipt && isDeepStrictEqual(paid,raw.entry) &&
    sha(Buffer.from(raw.response.audio_base64,'base64'))===v.audioHash &&
    isDeepStrictEqual(timing.alignment,raw.response.alignment) &&
    isDeepStrictEqual(timing.normalized_alignment,raw.response.normalized_alignment),
    'Изменились данные допуска EL-016');
}

function validate(file: string, format: string, script: string, alignment: Raw, normalized: Raw, language: string, reviewed?:string, wordMs?:number, residual?:Verified, finalEnd?:number, heardDecay=false) {
  const bin = 'node_modules/@remotion/compositor-win32-x64-msvc/';
  const probe = JSON.parse(execFileSync(bin+'ffprobe.exe', ['-v','error','-show_streams','-of','json',file],
    {windowsHide:true, stdio: 'pipe'}).toString());
  const stream = probe.streams[0];
  const duration = Number(stream?.duration);
  check(probe.streams.length === 1 && positive(duration) && stream.codec_name === 'mp3' &&
    format === `mp3_${stream.sample_rate}_${Number(stream.bit_rate)/1000}`, 'Неверный формат MP3');
  execFileSync(bin+'ffmpeg.exe', ['-v','error','-xerror','-i',file,'-f','null','-'], {stdio:'pipe', windowsHide:true});
  // A short, demonstrably silent PCM tail is part of the recording, not missing speech.
  let pcm:Buffer|undefined;
  let approvedEnd=finalEnd;
  if(residual) {
    const rate=Number(stream.sample_rate), end=alignment.character_end_times_seconds.at(-1)!;
    const letter=alignment.characters.reduce((last,c,i)=>/[\p{L}\p{N}]/u.test(c)?i:last,-1);
    const speech=residual.speechMs/1000;
    pcm=decode(file);
    check(!reviewed && stream.channels===1 && residual.audioHash===sha(readFileSync(file)) &&
      isDeepStrictEqual(alignment,normalized) && letter>=0 && alignment.characters.every((c,i)=>
        !/[\p{L}\p{N}]/u.test(c) || alignment.character_end_times_seconds[i]>alignment.character_start_times_seconds[i]) &&
      integer(residual.speechMs) && speech>=alignment.character_end_times_seconds[letter] && speech<=end &&
      pcm.length===residual.samples*2 && end<residual.samples/rate && duration-end>0.1 &&
      Math.abs(duration-residual.samples/rate)<=0.1,'Не подтверждены границы EL-016');
    approvedEnd=end;
  }
  const silentTail=(end:number)=>{
    if(approvedEnd!==undefined && end===approvedEnd) return true;
    if(stream.channels!==1 || end<=0) return false;
    return silentPcmTail(pcm??=decode(file),Number(stream.sample_rate),duration,end);
  };
  if(reviewed) {
    check(stream.channels===1,'Нужен моно MP3');
    const args=[script,[alignment,normalized] as [Raw,Raw],duration,pcm=decode(file),
      Number(stream.sample_rate),sha(readFileSync(file)),reviewed] as const;
    [alignment,normalized]=wordMs===undefined ? reviewedEnding(...args,heardDecay) : reviewedTail(...args,wordMs);
  }
  const {text, starts, ends, offsets, delta} = timing(alignment, duration, silentTail);
  const norm = timing(normalized, duration, silentTail);
  check(script === text, 'Разметка не соответствует Script.md');
  function span(index: number, part: string) {
    const content = part.trim();
    const from = index + part.indexOf(content);
    const first = offsets.get(from), last = offsets.get(from + content.length);
    check(first !== undefined && last !== undefined && last > first, 'Неверные границы текста');
    return {text: content, start: Math.min(duration, starts[first]), end: Math.min(duration, ends[last-1])};
  }
  function segments(granularity: 'word'|'sentence') {
    return Array.from(new Intl.Segmenter(language, {granularity}).segment(text))
      .filter(s => granularity === 'word' ? s.isWordLike : s.segment.trim())
      .map(s => span(s.index, s.segment));
  }
  const paragraphs = Array.from(text.matchAll(/[^\r\n]+/gu)).filter(m => m[0].trim()).map(m => span(m.index!,m[0]));
  return {duration, channels: stream.channels, endDelta: delta, normalizedEndDelta: norm.delta,
    normalizedMatches: norm.text === text, alignment, normalized_alignment: normalized,
    words: segments('word'), sentences: segments('sentence'), paragraphs};
}

function client() {
  const key = existsSync('.env') && parseEnv(read('.env')).ELEVENLABS_API_KEY;
  check(key && /^[!-~]{16,}$/.test(key) && process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0' &&
    !process.env.NODE_DEBUG && !process.env.SSLKEYLOGFILE, 'Проверьте .env, ELEVENLABS_API_KEY и безопасное соединение');
  const api = async (path: string, body?: object) => {
    const readOnly=body===undefined;
    for(let attempt=0;;attempt++) {
      let delay=500*2**attempt;
      const retry=readOnly && attempt<2;
      try {
        const response=await fetch('https://api.elevenlabs.io/v1/'+path,{
          method:readOnly?'GET':'POST',redirect:'error',signal:AbortSignal.timeout(readOnly?20000:600000),
          headers:{'xi-api-key':key,'Content-Type':'application/json','Cache-Control':'no-cache'},
          body:JSON.stringify(body),
        });
        if(response.ok) return {data:await response.json(),headers:response.headers};
        const wait=response.headers.get('retry-after');
        if(wait) delay=Math.max(delay,/^\d+$/.test(wait)?Number(wait)*1000:Date.parse(wait)-Date.now());
        check(retry && [408,429,500,502,503,504].includes(response.status) && delay<=10000,
          'ElevenLabs HTTP '+response.status);
        await response.body?.cancel();
      } catch(error) {
        if(!retry || !(error instanceof TypeError || (error instanceof Error && error.name==='TimeoutError'))) throw error;
      }
      console.warn('Повтор чтения ElevenLabs',attempt+1,'из 2 через',delay,'мс');
      await new Promise(resolve=>setTimeout(resolve,delay));
    }
  };
  return Object.assign(api, {fingerprint: sha(key)});
}
type Api = ReturnType<typeof client>;
function balance(s: any) {
  check(integer(s.character_limit) && integer(s.character_count), 'Нет данных баланса');
  return s.character_limit - s.character_count;
}

// One local checkpoint for the studio. Never add a history charge to a balance delta.
const checkpoint = 'System/ElevenLabs.json';
const legacy = 'System/Cache/ElevenLabs.json';
const lock = checkpoint+'.pending';
type Snapshot = {
  fingerprint: string; tier: string; reset: number; quota: number; limit: number | null;
  used: number; accountUsed: number; apiUsed: number; since: number;
};
type Confirmation = [limit: Snapshot['limit'], used: number];
// Only an explicitly confirmed null means unlimited. Missing or malformed limits fail closed.
function keyRemaining({limit,used}: Snapshot) {
  check(integer(used) && (limit===null || (integer(limit) && limit>0 && used<=limit)),
    'Проверьте лимит и расход ключа');
  return limit===null ? 'Unlimited' : limit-used;
}
function validateState(s:Snapshot) {
  check(s && Object.keys(s).length===9 && typeof s.fingerprint==='string' && /^[a-f0-9]{64}$/.test(s.fingerprint)
    && identifier(s.tier) && [s.reset,s.quota,s.accountUsed,s.since,s.apiUsed].every(integer)
    && s.accountUsed<=s.quota && s.since>0 && s.reset>s.since/1000,
    'Повреждены данные ElevenLabs. Сверьте финансовое состояние');
  keyRemaining(s);
}
function migrate() {
  check(!existsSync(legacy+'.pending') && !existsSync(legacy+'.tmp') && !existsSync(checkpoint+'.tmp'),
    'Не завершена запись финансового состояния. Сверьте файлы ElevenLabs');
  const old=existsSync(legacy), active=existsSync(checkpoint);
  try {
    if(active) validateState(JSON.parse(read(checkpoint)));
    if(!old) return;
    check(!existsSync(lock),'Миграция невозможна во время списания');
    const original=read(legacy);
    validateState(JSON.parse(original));
    if(active) {
      check(original===read(checkpoint),'Конфликт двух финансовых файлов ElevenLabs');
      unlinkSync(legacy);
    } else {
      // Same volume: interruption leaves the complete file at one of the two paths.
      renameSync(legacy,checkpoint);
      check(read(checkpoint)===original,'Сверьте результат переноса ElevenLabs');
    }
  } catch(error) {
    if(error instanceof Stop) throw error;
    throw new Stop('Проверьте целостность и доступность финансовых файлов ElevenLabs');
  }
}
function save(state: Snapshot) {
  validateState(state);
  if(existsSync(checkpoint+'.tmp')) {
    check(existsSync(lock) && read(checkpoint+'.tmp')===JSON.stringify(state),'Конфликт незавершённой финансовой записи');
  } else writeFileSync(checkpoint+'.tmp', JSON.stringify(state), {flag:'wx',flush:true});
  renameSync(checkpoint+'.tmp',checkpoint);
}
async function usage(api: Api, since: number) {
  const end = (Math.floor(Date.now()/86400000)+1)*86400000-1000;
  const {data} = await api('usage/character-stats?breakdown_type=all_api_keys&include_workspace_metrics=true'
    +`&metric=credits&start_unix=${since}&end_unix=${end}`);
  check(data.time?.[0] === since && data.time.at(-1) === end-86399000 &&
    data.time.every((day: number,i: number) => day === since+i*86400000) && data.usage, 'Нет полной статистики API');
  let total = 0;
  for (const series of Object.values(data.usage)) {
    check(Array.isArray(series) && series.length === data.time.length && series.every(integer), 'Неверная статистика API');
    total += series.reduce((a,b) => a+b,0);
  }
  return total;
}
function period(state: Snapshot, sub: any) {
  check(state.tier === sub.tier && state.reset === sub.next_character_count_reset_unix &&
    state.quota === sub.character_limit && state.reset > Date.now()/1000,
    'Изменились период, тариф или квота. Сверьте лимит и расход ключа');
}
async function reconcile(api: Api, sub: any, confirmation?: Confirmation) {
  check(!existsSync(lock), 'Незавершённое списание в студии');
  const prior: Snapshot | undefined = existsSync(checkpoint) ? JSON.parse(read(checkpoint)) : undefined;
  const samePeriod = prior && prior.fingerprint===api.fingerprint && prior.reset===sub.next_character_count_reset_unix;
  const since = confirmation && !samePeriod ? (Math.floor(Date.now()/86400000)-32)*86400000 : prior?.since;
  check(since && integer(since), 'Сначала подтвердите лимит и уже использованные кредиты ключа');
  const apiUsed = await usage(api,since);
  const accountUsed = sub.character_count;
  if (confirmation) {
    const [limit,used] = confirmation;
    const state = {fingerprint:api.fingerprint, tier:sub.tier, reset:sub.next_character_count_reset_unix,
      quota:sub.character_limit, accountUsed, used, limit, since, apiUsed};
    period(state,sub);
    validateState(state);
    if (samePeriod) {
      check(used >= prior.used + Math.max(0,accountUsed-prior.accountUsed,apiUsed-prior.apiUsed),
        'Нельзя уменьшить уже учтённый расход в том же периоде');
    }
    return state;
  }
  check(prior && prior.fingerprint === api.fingerprint, 'Изменился ключ');
  period(prior,sub);
  const delta = accountUsed-prior.accountUsed;
  check(integer(prior.used) && integer(delta) && integer(apiUsed-prior.apiUsed) &&
    apiUsed-prior.apiUsed === delta, 'Изменение баланса и статистика API не согласованы');
  return {...prior, accountUsed, apiUsed, used:prior.used+delta};
}
async function settle(api: Api, state: Snapshot, cost: number) {
  // History alone cannot rule out concurrent spending. Poll reads only, up to 155 s.
  for (const wait of [0,5000,...Array<number>(15).fill(10000)]) {
    if (wait) await new Promise(resolve => setTimeout(resolve,wait));
    const {data: sub} = await api('user/subscription');
    period(state,sub);
    const after = balance(sub);
    const delta = sub.character_count-state.accountUsed;
    if (!delta && cost) continue;
    check(delta === cost, 'Изменение баланса не совпадает со списанием');
    const apiDelta=await usage(api,state.since)-state.apiUsed;
    if(!apiDelta && cost) continue;
    check(apiDelta===cost, 'Статистика API расходится со списанием');
    return {after, updated:{...state, accountUsed:sub.character_count, used:state.used+cost, apiUsed:state.apiUsed+cost}};
  }
  throw new Stop('Баланс не обновился. Сверьте списание вручную');
}

async function plan(api: Api, input: Input, previous?: Bill, confirmation?: Confirmation, batch?: number[]) {
  const {quote: q, settings: s, text, approvedBudget} = input;
  const {data: models} = await api('models');
  const model = models.find((m: any) => m.model_id === s.modelId);
  const voices=[];
  for(const id of new Set(batch ? input.turns.map(t=>t.settings.voiceId).concat(s.voiceId) : [s.voiceId])) {
    const {data:v}=await api('voices/'+id);
    check(v.voice_id===id,'Voice ID не совпадает');
    voices.push(v);
  }
  const {data: sub} = await api('user/subscription');
  const before = balance(sub);
  if(s.outputFormat === 'mp3_44100_192') check(['creator','pro','scale','business','enterprise'].includes(sub.tier),
    'MP3 192 кбит/с требует подтверждённого тарифа Creator или выше');
  const count = [...text].length;
  const max = sub.tier === 'free' ? model?.max_characters_request_free_user : model?.max_characters_request_subscribed_user;
  check(model?.can_do_text_to_speech && !model.requires_alpha_access && (batch ?? [count]).every(n => n <= max) &&
    model.languages.some((l: any) => l.language_id === s.language), 'Модель, язык или длина недоступны');
  for(const voice of voices) check( (!voice.available_for_tiers?.length || voice.available_for_tiers.includes(sub.tier))
    && !voice.sharing?.disable_at_unix && (voice.category !== 'professional' ||
      voice.high_quality_base_model_ids?.includes(s.modelId)), 'Голос недоступен для выбранной модели');
  const voiceRate=q?.voiceMultiplier;
  check(voices.every(v=>(v.sharing?.rate ?? (v.category==='premade'?1:undefined))===voiceRate),'Проверьте множители всех голосов');
  const rates = model.model_rates;
  console.log({tier: sub.tier, before, count, voiceRate, rates});
  // The API model multiplier isn't the account's effective credits per character.
  check(q && q.tier === sub.tier && q.modelId === s.modelId && positive(q.creditsPerCharacter) &&
    positive(voiceRate) && q.voiceMultiplier === voiceRate && positive(q.modelMultiplier) &&
    q.modelMultiplier === rates?.character_cost_multiplier && rates.cost_discount_multiplier === 1,
    'Нет подтверждения тарификации или изменились условия');
  check(sub.can_extend_character_limit === false && ['active','free'].includes(sub.status), 'Проверьте подписку и перерасход');
  const estimate = (batch ?? [count]).reduce((sum,n) => sum + Math.ceil(n*q.creditsPerCharacter*voiceRate),0);
  const base = previous?.base ?? estimate;
  const reserve = Math.ceil(base / 5);
  const budget = approvedBudget ?? previous?.budget ?? base + reserve;
  const spent = previous?.spent ?? 0;
  const state = await reconcile(api,sub,confirmation);
  const estimatedKeyRemaining = keyRemaining(state);
  console.log({estimate, base, reserve, budget, spent, estimatedKeyRemaining, apiUsed:state.apiUsed, reset:state.reset});
  check(integer(estimate) && estimate > 0 && integer(budget) && estimate + spent <= budget, 'Превышен бюджет выпуска');
  check(before >= estimate, 'Недостаточно баланса подписки');
  check(estimatedKeyRemaining==='Unlimited' || estimatedKeyRemaining >= estimate, 'Недостаточно лимита ключа');
  return {state, estimate:{before, count, estimate, base, reserve, budget, spent, tier: q.tier,
    rate: q.creditsPerCharacter, voiceRate}};
}
type Bill = {base: number; spent: number; budget: number};

function current(audio: string, manifest: string, input: Input) {
  if (!existsSync(audio) && !existsSync(manifest)) return;
  check(existsSync(audio) && existsSync(manifest), 'Неполный комплект Audio, нужна ручная проверка');
  const {checksum, ...entry} = JSON.parse(read(manifest));
  const b = entry.bill;
  check(checksum === sha(JSON.stringify(entry)) && entry.audioHash === sha(readFileSync(audio))
    && b && integer(b.spent) && integer(b.base) && integer(b.budget), 'Изменён или не опознан результат, проверьте Audio');
  if (entry.hash === input.hash) {
    const t = entry.timing;
    if(entry.residual) verifyReceipt(resolve(manifest,'../..'),entry);
    if(entry.finalEnd!==undefined) {
      const last=entry.joins.at(-1), folder=resolve(manifest,'..');
      const segment=checkedEntry(join(folder,'Segments',last.id+'.json'));
      verifyReceipt(folder,segment);
      check(last.audioHash===segment.audioHash && last.samples===segment.residual.samples &&
        entry.finalEnd===last.start+segment.timing.alignment.character_end_times_seconds.at(-1),
        'Изменился последний сегмент EL-016');
    }
    check(isDeepStrictEqual(t, validate(audio, input.settings.outputFormat, input.text,
      t.alignment, t.normalized_alignment, input.settings.language,undefined,undefined,entry.residual,entry.finalEnd)), 'Не пройдена проверка сохранённой разметки');
  }
  return {hash: entry.hash as string, bill: b as Bill, checksum, entry};
}

// Publish the manifest last. The exclusive pending directory also survives process termination.
function publish(pending: string, audio: string, manifest: string, segments?:string) {
  const files = segments ? [audio,manifest,segments] : [audio,manifest];
  const moved: string[] = [], installed: string[] = [];
  try {
    for (const [i,file] of files.entries()) {
      if (existsSync(file)) {
        renameSync(file, join(pending,'old'+i));
        moved.push(file);
      }
      renameSync(join(pending,'new'+i),file);
      installed.push(file);
    }
  } catch (error) {
    for (const file of installed.reverse()) renameSync(file,join(pending,'new'+files.indexOf(file)));
    for (const file of moved) renameSync(join(pending,'old'+files.indexOf(file)),file);
    throw error;
  }
  for (const file of moved) {
    const prev=join(pending,'old'+files.indexOf(file));
    if(file===segments) {
      const backup=join('System/Temp/ElevenLabs','Previous-'+Date.now());
      mkdirSync('System/Temp/ElevenLabs',{recursive:true});
      renameSync(prev,backup);
    } else unlinkSync(prev);
  }
  unlinkSync(join(pending,'request.json'));
  rmdirSync(pending);
}


// Only cut at closed sentences. Prefer intact older spans, then paragraph breaks.
function splitSpeech(input:Input, known:string[], speaker?:string) {
  const {text,settings} = input;
  const sentences = [...new Intl.Segmenter(settings.language,{granularity:'sentence'}).segment(text)]
    .map(x => ({start:x.index+x.segment.length-x.segment.trimStart().length, value:x.segment.trim()}))
    .filter(x => x.value);
  const ends = sentences.map(x=>x.start+x.value.length);
  const pieces: {text:string; start:number; end:number; context:Part['context']}[] = [];
  for (let first=0; first<sentences.length;) {
    const start = sentences[first].start;
    let best = first, score = Infinity;
    for (let i=first;i<sentences.length;i++) {
      const end = ends[i], last = i===sentences.length-1;
      if (!last && !/[.!?…][»"'”’)]*$/u.test(sentences[i].value)) continue;
      const length = end-start;
      if (known.includes(text.slice(start,end))) { best=i; break; }
      const gap = text.slice(end,sentences[i+1]?.start);
      const nextKnown = !last && known.some(t=>text.startsWith(t,sentences[i+1].start));
      const rank = Math.abs(length-2200) + (length<1500||length>3000 ? 1400 : 0)
        + (!last && text.length-end<1200 ? 1800 : 0)
        - (last ? 1200 : /\n\s*\n/.test(gap) ? 1200 : gap.includes('\n') ? 800 : 0);
      if (nextKnown || rank<score) {best=i;score=rank;}
      if (nextKnown || length>3200) break;
    }
    const end = ends[best];
    const context: Part['context'] = {};
    if (settings.modelId==='eleven_v4_turbo') {
      const prev=sentences[first-1]?.value, next=sentences[best+1]?.value;
      if (prev && prev.length<=500) context.previous_text=prev;
      if (next && next.length<=500) context.next_text=next;
    }
    pieces.push({text:text.slice(start,end),start,end,context});
    first=best+1;
  }
  return pieces.map((piece,i)=>({...piece,settings,speaker,scriptStart:piece.start,id:String(i+1).padStart(3,'0'),
    hash:sha(JSON.stringify({text:piece.text,settings,speaker,context:piece.context,endpoint:'v1/with-timestamps'}))}));
}

type Piece = ReturnType<typeof splitSpeech>[number];
function divide(input:Input, known:{speaker?:string;text:string}[]) {
  if(!input.turns.length) return splitSpeech(input,known.map(d=>d.text));
  const pieces:Piece[]=[];
  for(const t of input.turns) {
    const text=input.text.slice(t.start,t.end);
    // A short turn remains one request even if its former text is now a prefix.
    const previous=text.length<=3000 ? [] : known.filter(d=>d.speaker===t.speaker).map(d=>d.text);
    for(const p of splitSpeech({...input,text,settings:t.settings},previous,t.speaker)) {
      pieces.push({...p,id:String(pieces.length+1).padStart(3,'0'),start:t.start+p.start,end:t.start+p.end,
        scriptStart:t.scriptStart+p.start});
    }
  }
  return pieces;
}
const bin4 = 'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
function decode(path:string) {
  const wav=execFileSync(bin4,['-v','error','-xerror','-i',path,'-c:a','pcm_s16le','-f','wav','-'],
    {maxBuffer:512*1024*1024,windowsHide:true,stdio:'pipe'});
  for(let i=12;i+8<=wav.length;) {
    if(wav.toString('ascii',i,i+4)==='data') return wav.subarray(i+8);
    const n=wav.readUInt32LE(i+4);
    i+=8+n+(n%2);
  }
  throw new Stop('Нет PCM в потоке WAV');
}
const rawTrack = ():Raw => ({characters:[],character_start_times_seconds:[],character_end_times_seconds:[]});
function append(track:Raw, source:Raw|string, start:number, end:number) {
  const gap = typeof source==='string';
  const chars = gap ? [...source] : source.characters;
  chars.forEach((c,i)=>{
    track.characters.push(c);
    track.character_start_times_seconds.push(gap ? start+(end-start)*i/chars.length :
      Math.min(end,start+source.character_start_times_seconds[i]));
    track.character_end_times_seconds.push(gap ? start+(end-start)*(i+1)/chars.length :
      Math.min(end,start+source.character_end_times_seconds[i]));
  });
}

function checkedEntry(path:string) {
  const {checksum,...data}=JSON.parse(read(path));
  check(checksum===sha(JSON.stringify(data)), 'Повреждены метаданные сегмента. Восстановите из Git');
  return data;
}
function writeEntry(path:string, data:object) {
  writeFileSync(path,JSON.stringify({...data,checksum:sha(JSON.stringify(data))}),{flag:'wx',flush:true});
}

// FFmpeg reports gated integrated loudness, loudness range and oversampled true peak.
function loudness(source:Buffer|string, hz:string) {
  const args=typeof source==='string' ? ['-i',source] : ['-f','s16le','-ar',hz,'-ac','1','-i','-'];
  const r=spawnSync(bin4,['-hide_banner','-nostats','-xerror',...args,
    '-af','loudnorm=I=-16:TP=-1.5:print_format=json','-f','null','-'],
    {input:typeof source==='string'?undefined:source,windowsHide:true});
  const match=r.stderr?.toString().match(/{[^{}]*"input_i"[^{}]*}/);
  check(r.status===0 && match,'FFmpeg не измерил громкость');
  const m=JSON.parse(match[0]);
  return {lufs:Number(m.input_i),peak:Number(m.input_tp),range:Number(m.input_lra)};
}

// Constant programme gain. Only peaks above the ceiling trigger a short gain envelope.
function protect(pcm:Buffer, rate:number, gains:Float64Array, ceiling:number) {
  const size=Math.round(rate*0.005), count=Math.ceil(pcm.length/2/size);
  const cap=32767*10**(ceiling/20);
  const limit=new Float64Array(count+1).fill(1);
  for(let i=0;i<count;i++) {
    let peak=0;
    for(let j=i*size;j<Math.min((i+1)*size,pcm.length/2);j++)
      peak=Math.max(peak,Math.abs(pcm.readInt16LE(j*2))*gains[i]);
    if(peak>cap) limit[i]=limit[i+1]=Math.min(limit[i],cap/peak);
  }
  // Look ahead one block, then recover smoothly over about 60 ms.
  for(let i=1;i<=count;i++) limit[i]=Math.min(limit[i],limit[i-1]+(1-limit[i-1])/12);
  const out=Buffer.allocUnsafe(pcm.length);
  let min=1;
  for(let j=0;j<pcm.length/2;j++) {
    const i=Math.floor(j/size);
    const k=limit[i]+(limit[i+1]-limit[i])*(j%size)/size;
    min=Math.min(min,k);
    out.writeInt16LE(Math.round(pcm.readInt16LE(j*2)*gains[i]*k),j*2);
  }
  return {out,reduction:-20*Math.log10(min)};
}

function master(pcm:Buffer,hz:string,file:string,regions:{voice:string;start:number;end:number}[],encode:(data:Buffer)=>void) {
  const rate=Number(hz),size=Math.round(rate*0.005);
  const before=loudness(pcm,hz);
  check(Number.isFinite(before.lufs),'Недостаточно речи для измерения LUFS');
  const voices=new Map<string,Buffer[]>();
  for(const r of regions) {
    if(!voices.has(r.voice)) voices.set(r.voice,[]);
    voices.get(r.voice)!.push(pcm.subarray(r.start*2,r.end*2));
  }
  // Measure all turns of the same voice together. Avoid chasing individual lines.
  const levels=Array.from(voices,([voice,parts])=>{
    const data=voices.size>1?Buffer.concat(parts):pcm;
    const lufs=voices.size===1?before.lufs:data.length>=rate*4?loudness(data,hz).lufs:null;
    const trim=lufs!==null && Number.isFinite(lufs) ? Math.max(-2,Math.min(2,(before.lufs-lufs)*0.5)) : 0;
    return {voice,lufs,trim};
  });
  const gains=new Float64Array(Math.ceil(pcm.length/2/size)).fill(1);
  const balanced=Buffer.alloc(pcm.length);
  for(const r of regions) {
    const db=levels.find(l=>l.voice===r.voice)!.trim;
    gains.fill(10**(db/20),Math.round(r.start/size),Math.round(r.end/size));
  }
  // Leave headroom during measurement, before the final peak guard.
  for(let i=0;i<pcm.length/2;i++) balanced.writeInt16LE(Math.round(pcm.readInt16LE(i*2)*gains[Math.floor(i/size)]/2),i*2);
  const integrated=voices.size===1?before.lufs:loudness(balanced,hz).lufs+20*Math.log10(2);
  let gain=Math.abs(integrated+16)<=0.5 ? 0 : -16-integrated;
  let ceiling=-2.2;
  for(let pass=0;pass<3;pass++) {
    const {out,reduction}=protect(pcm,rate,gains.map(k=>k*10**(gain/20)),ceiling);
    encode(out);
    const after=loudness(file,hz);
    if(Math.abs(after.lufs+16)<=1 && after.peak<=-1.5)
      return {version:1,before,levels,gain,ceiling,reduction,after};
    check(Number.isFinite(after.lufs) && Number.isFinite(after.peak),'Нет метрик итогового MP3');
    if(after.peak>-1.5) ceiling-=after.peak+1.8;
    if(Math.abs(after.lufs+16)>1) gain+=-16-after.lufs;
  }
  throw new Stop('Не достигнуты LUFS или True Peak. Проверьте сохранённые сегменты без повторной оплаты');
}

export function muteReviewedTail(pcm:Buffer,rate:number,ms:number) {
  check(integer(ms) && ms>0 && ms<=150,'Неверная длина хвоста');
  const cut=pcm.length/2-Math.round(ms*rate/1000);
  const quiet=Math.round(rate*0.08), fade=Math.round(rate*0.002);
  let last=cut;
  while(last>=quiet && cut-last<=fade) {
    let n=last;
    while(n>=last-quiet && Math.abs(pcm.readInt16LE(n*2))<104) n--;
    if(n<last-quiet) break;
    last=n-1;
  }
  check(last>=quiet && cut-last<=fade,'Нет тихой границы');
  // Only bridge a sub-2 ms low-level onset. Leave the paid MP3 intact.
  for(let n=last+1;n<cut;n++)
    check(Math.abs(pcm.readInt16LE(n*2))<256,'Слишком громкий переход');
  for(let n=last+1;n<cut;n++)
    pcm.writeInt16LE(Math.round(pcm.readInt16LE(n*2)*(cut-n)/(cut-last)),n*2);
  pcm.fill(0,cut*2);
}

// Count decoded samples, not MP3 frame durations. Keep all speech and add only missing silence.
function assemble(work:string, file:string, input:Input, pieces:Piece[]) {
  const {settings:s,text} = input;
  const [,hz,kbps] = s.outputFormat.split('_');
  const rate=Number(hz), chunks:Buffer[]=[];
  const original=rawTrack(), normalized=rawTrack();
  let cursor=0, offset=0, tail=0, finalEnd:number|undefined;
  const joins=pieces.map((part,i)=>{
    const base=join(work,part.id), data=checkedEntry(base+'.json');
    const pcm=decode(base+'.mp3'), samples=pcm.length/2;
    check(data.hash===part.hash && data.timing.channels===1 && samples>0,'Проверьте сегмент '+part.id);
    // Only an explicitly reviewed recording may have context leakage after the last word.
    const muted=input.muteTailMs?.[data.audioHash] ?? 0;
    if(data.residual) {
      verifyReceipt(resolve(work,'..'),data);
      check(!muted && samples===data.residual.samples,'Изменён PCM EL-016');

    }
    if (muted) muteReviewedTail(pcm,rate,muted);
    check(Math.abs(pcm.readInt16LE(0))<512 && Math.abs(pcm.readInt16LE(pcm.length-2))<512,
      'Резкая граница аудио. Прослушайте начало и конец сегмента '+part.id);
    const silence = (reverse:boolean) => {
      let n=0;
      while(n<samples && Math.abs(pcm.readInt16LE(2*(reverse?samples-1-n:n)))<104) n++;
      return n;
    };
    const gap=text.slice(offset,part.start);
    check(!gap.trim(),'Пропущен текст на стыке');
    const target=part.speaker && i && pieces[i-1].speaker!==part.speaker
      ? (/[?!…]$/.test(pieces[i-1].text)?0.38:0.32) : gap.includes('\n')?0.45:0.28;
    const pause=i ? Math.max(0, Math.round(rate*target)-tail-silence(false)) : 0;
    tail=silence(true);
    const start=(cursor+pause)/rate, end=(cursor+pause+samples)/rate;
    for (const track of [original,normalized]) append(track,gap,cursor/rate,start);
    append(original,data.timing.alignment,start,end);
    if(data.residual && i===pieces.length-1) finalEnd=original.character_end_times_seconds.at(-1);
    append(normalized,data.timing.normalized_alignment,start,end);
    if(pause) chunks.push(Buffer.alloc(pause*2));
    chunks.push(pcm);
    offset=part.end;
    cursor+=pause+samples;
    return {id:part.id,hash:part.hash,audioHash:data.audioHash,historyId:data.historyId,
      ...(part.speaker?{speaker:part.speaker,voiceId:part.settings.voiceId,text:part.text,
        scriptFrom:part.scriptStart,scriptTo:part.scriptStart+part.text.length}:{}),
      from:part.start,to:part.end,start,end,mutedTailMs:muted,pauseSamples:pause,samples};
  });
  for (const track of [original,normalized]) append(track,text.slice(offset),cursor/rate,cursor/rate);
  const encode=(data:Buffer)=>execFileSync(bin4,['-v','error','-f','s16le','-ar',hz,'-ac','1','-i','-','-c:a','libmp3lame','-y',
    '-b:a',kbps+'k','-write_xing','1','-f','mp3',file],{input:data,windowsHide:true,stdio:'pipe'});
  const pcm=Buffer.concat(chunks);
  const regions=joins.map((j,i)=>({voice:pieces[i].settings.voiceId,start:Math.round(j.start*rate),end:Math.round(j.end*rate)}));
  const mastering=input.mastering===false ? undefined : master(pcm,hz,file,regions,encode);
  if(!mastering) encode(pcm);
  const decoded=decode(file);
  check(decoded.length>=cursor*2 && decoded.length-cursor*2<rate*0.002,'Изменилась длина PCM при кодировании');
  for(let j=cursor*2;j<decoded.length;j+=2) check(Math.abs(decoded.readInt16LE(j))<104,'Непредвиденный хвост MP3');
  const t=validate(file,s.outputFormat,text,original,normalized,s.language,undefined,undefined,undefined,finalEnd);
  return {timing:t,joins,finalEnd,decodedDuration:decoded.length/2/rate,mastering};
}

// EL-014. Only an isolated end mismatch on two intact, identical tracks is deferrable.
function localEnd(error:unknown, raw:any, text:string, file:string) {
  if(!(error instanceof Stop) || !['Длительность расходится с метками более чем на 100 мс',
    'Повреждены интервалы разметки'].includes(error.message)) return false;
  const a:Raw=raw.response.alignment;
  if(!isDeepStrictEqual(a,raw.response.normalized_alignment) || a.characters.join('')!==text) return false;
  const stream=JSON.parse(execFileSync(bin4.replace('ffmpeg.exe','ffprobe.exe'),
    ['-v','error','-show_streams','-of','json',file],{windowsHide:true}).toString()).streams[0];
  const duration=Number(stream.duration), pcm=decode(file).length/2/Number(stream.sample_rate);
  check(stream.channels===1 && pcm>0 && Math.abs(duration-pcm)<=.1,'Проверьте PCM');
  const end=a.character_end_times_seconds.at(-1)!;
  timing(a,Math.max(duration,end),()=>true);
  if(end>duration+.1) {
    const start=a.character_start_times_seconds.at(-1)!;
    return /^[.!?…]$/u.test(a.characters.at(-1)!) && start<Math.min(duration,pcm) && end-start<=.45;
  }
  return end>0 && end<duration-.1 && end<pcm;
}

type Review={heardDecay?:boolean; id?:string; hash?:string; ms?:number; residual?:Residual};
const receiptName=(run:string,id:string)=>'EL-014-'+run+'-'+id+'.json';

function deferredPair(folder:string, base:string, p:Piece, run:string, budget:number|undefined, review?:Review) {
  if(!existsSync(base+'.json')) return;
  const priorDigest=sha(readFileSync(base+'.json'));
  const {deferred,replacement,...data}=checkedEntry(base+'.json');
  if(!deferred) return;
  check(!existsSync(lock),'Незавершённое списание');
  const receipt=join(folder,'Receipts',receiptName(run,p.id));
  const raw=checkedEntry(receipt), state:Snapshot=JSON.parse(read(checkpoint));
  validateState(state);
  const individual=review?.id===p.id ? review?.residual : undefined;
  const tmpReview=join(folder,'.EL-016-'+run+'-'+p.id);
  check(individual || !existsSync(tmpReview),'Повторите прерванный допуск EL-016');
  const alternate=individual && replacement?.error && individual.receipt===replacement.receipt;
  const archive=attemptPath(folder,run,p.id);
  const originalAudio=alternate ? archive+'.original.mp3' : base+'.mp3';
  const {bill:b}=data;
  check(data.id===p.id && data.run===run && data.hash===p.hash && deferred.text===p.text &&
    isDeepStrictEqual(data.context,p.context) && isDeepStrictEqual(data.settings,p.settings) &&
    isDeepStrictEqual(data,raw.entry) && sha(readFileSync(receipt))===deferred.receipt &&
    sha(readFileSync(originalAudio))===data.audioHash &&
    sha(Buffer.from(raw.response.audio_base64,'base64'))===data.audioHash &&
    integer(b.cost) && integer(b.spent) && b.spent<=(budget??b.budget) &&
    state.fingerprint===deferred.key && state.reset===deferred.reset &&
    state.accountUsed>=deferred.accountUsed && state.apiUsed>=deferred.apiUsed && state.used>=deferred.used,
    'Несогласованная очередь EL-014 '+p.id);
  if(review && (!review.id || review.id===p.id)) {
    const attempt={at:new Date().toISOString(),hash:review.hash,wordMs:review.ms,heardDecay:review.heardDecay};
    if(individual) {
      const chosen=alternate?checkedEntry(archive+'.json'):raw;
      const item=chosen.entry, audio=alternate?archive+'.mp3':originalAudio;
      const active=sha(readFileSync(base+'.mp3'));
      check(individual.run===run && review.hash===item.audioHash && item.hash===p.hash &&
        (active===data.audioHash || (alternate && active===item.audioHash)) &&
        isDeepStrictEqual(item.settings,p.settings) && isDeepStrictEqual(item.context,p.context) &&
        state.quota-state.accountUsed<=item.bill.before-item.bill.cost &&
        state.fingerprint===client().fingerprint && !existsSync(checkpoint+'.tmp'),
        'Не подтверждены попытка или оплата EL-016');
      const residual:Verified={...individual,id:p.id,project:deferred.project,historyId:item.historyId,
        audioHash:item.audioHash,replacement:!!alternate};
      const timing=validate(audio,item.settings.outputFormat,p.text,chosen.response.alignment,
        chosen.response.normalized_alignment,item.settings.language,undefined,undefined,residual);
      const entry={...item,replacement,timing,residual,review:{...deferred,attempt}};
      verifyReceipt(folder,entry);
      // The archived pair permits replay after either rename. Commit metadata last.
      const tmp=tmpReview;
      check(!existsSync(lock) && isDeepStrictEqual(state,JSON.parse(read(checkpoint))) && sha(readFileSync(base+'.json'))===priorDigest,'Очередь изменилась');
      if(!existsSync(tmp)) writeEntry(tmp,entry);
      const staged=checkedEntry(tmp);
      entry.review.attempt.at=staged.review.attempt.at;
      check(isDeepStrictEqual(staged,JSON.parse(JSON.stringify(entry))),'Конфликт допуска EL-016');
      if(alternate && active!==item.audioHash) {
        preserve(tmp+'.mp3',audio);
        renameSync(tmp+'.mp3',base+'.mp3');
      }
      check(sha(readFileSync(base+'.mp3'))===item.audioHash && !existsSync(lock),'Конфликт MP3 EL-016');
      renameSync(tmp,base+'.json');
      console.log(p.id,'Успешно EL-016',item.historyId);
      return;
    }
    let result;
    try {
      result=validate(base+'.mp3',data.settings.outputFormat,p.text,raw.response.alignment,
        raw.response.normalized_alignment,data.settings.language,review.hash,review.ms,undefined,undefined,review.heardDecay);
    } catch(error) {
      if(!(error instanceof Stop)) throw error;
      deferred.attempts.push({...attempt,error:error.message});
    }
    const tmp=base+'.review';
    const {project,text,reason,receipt:receiptHash,attempts}=deferred;
    check(!existsSync(lock),'Идёт платная операция');
    writeEntry(tmp,{...data,replacement,...(result ? {timing:result,review:{project,text,reason,receipt:receiptHash,attempts,attempt}} : {deferred})});
    check(sha(readFileSync(base+'.json'))===priorDigest,'Очередь изменилась');
    renameSync(tmp,base+'.json');
    if(result) return;
  }
  console.log(p.id,'Требует проверки',deferred.reason,deferred.attempts.at(-1)?.error??'');
  return b as Bill;
}

type Replacement={id:string; permit?:string};
const attemptPath=(folder:string,run:string,id:string)=>join(folder,'Receipts','EL-015-'+run+'-'+id);
function permitFor(dir:string,row:any,estimate:number,budget:number) {
  return sha(JSON.stringify(['EL-015',dir,row.deferred.project,row.run,row.id,row.hash,
    row.historyId,row.deferred.receipt,row.audioHash,1,estimate,budget]));
}
function preserve(file:string,source:string) {
  const bytes=readFileSync(source);
  if(!existsSync(file)) writeFileSync(file,bytes,{flag:'wx',flush:true});
  check(readFileSync(file).equals(bytes),'Конфликт архива EL-015');
}

async function segmented(dir:string,input:Input,folder:string,audio:string,manifest:string,
    old:ReturnType<typeof current>,dry:boolean,force?:string,confirmation?:Confirmation,defer=false,review?:Review,replace?:Replacement) {
  const library=join(folder,'Segments'),work=join(folder,'.narration-work'),pending=join(folder,'.narration-pending');
  const prior = old?.entry.joins ?? [];
  const records = new Map<string,ReturnType<typeof checkedEntry>>();
  if (existsSync(library)) {
    const names=readdirSync(library);
    check(names.length===prior.length*2,'Неполный набор Segments. Восстановите файлы из Git');
    for(const row of prior) {
      const base=join(library,row.id),data=checkedEntry(base+'.json');
      check(data.hash===row.hash && data.audioHash===row.audioHash && data.id===row.id,'Несогласованные метаданные');
      if(sha(readFileSync(base+'.mp3'))!==row.audioHash) {
        check(force===row.id,'Повреждение '+row.id+'. Восстановите из Git или явно укажите --regenerate '+row.id);
      }
      if(data.residual) verifyReceipt(folder,data);
      records.set(row.id,data);
    }
  } else check(!prior.length,'Отсутствуют ранее оплаченные Segments. Восстановите из Git');
  const pieces=divide(input,[...records.values()].map(d=>({speaker:d.speaker,text:d.timing.alignment.characters.join('')})));
  check(!force || pieces.some(p=>p.id===force),'Нет такого сегмента');
  const run=sha(JSON.stringify([input.hash,old?.checksum,force]));
  const unmixedRun=sha(JSON.stringify([input.unmixedHash,old?.checksum,force]));
  const staged=existsSync(work)?readdirSync(work):[];
  const files=pieces.flatMap(p=>[p.id+'.json',p.id+'.mp3']);
  check(staged.every(f=>files.includes(f)), 'Проверьте незавершённую сборку');
  const archive=join(folder,'Receipts');
  const prefix='EL-014-'+run+'-';
  for(const name of existsSync(archive)?readdirSync(archive):[]) {
    if(name.startsWith('EL-015-'+run+'-')) {
      const id=name.slice(('EL-015-'+run+'-').length).split('.')[0];
      check(staged.includes(id+'.json') && checkedEntry(join(work,id+'.json')).replacement,
        'Незавершённая замена EL-015');
    }
    if(!name.startsWith(prefix)) continue;
    const id=name.slice(prefix.length,-5);
    const active=staged.includes(id+'.json') && checkedEntry(join(work,id+'.json'));
    check(files.includes(id+'.json') && active && staged.includes(id+'.mp3') &&
      (active.replacement?.originalId??active.historyId)===checkedEntry(join(archive,name)).entry.historyId,
      'Потерян оплаченный сегмент EL-014');
  }
  const waiting:string[]=[];
  if(review?.id) {
    check(pieces.some(p=>p.id===review.id) && checkedEntry(join(work,review.id+'.json')).deferred,
      'Сегмент отсутствует в очереди EL-014');
  }
  let charged=old?.bill.spent??0;
  // Original charges follow script order. Replacements follow actual payment order.
  const extras:{bill:Bill & {cost:number}; historyId:string}[]=[];
  const histories=new Set<string>();
  let gap=false;
  for(const p of pieces) {
    const meta=join(work,p.id+'.json');
    if(!existsSync(meta)) {gap=true; continue;}
    const row=checkedEntry(meta);
    if(row.residual) check(row.run===run && row.residual.project===input.hash && row.id===p.id &&
      !input.muteTailMs?.[row.audioHash],'Изменился запуск EL-016');
    if(row.run!==run) continue;
    let original=row;
    if(row.replacement) {
      const path=attemptPath(folder,run,p.id);
      original=checkedEntry(path+'.original.json');
      const next=checkedEntry(path+'.json').entry;
      const r=row.replacement;
      const selected=r.error && !row.residual?.replacement ? original : next;
      check(original.deferred && original.historyId===r.originalId && original.run===run &&
        original.hash===p.hash && next.run===run && next.hash===p.hash && next.id===p.id &&
        original.deferred.receipt===sha(readFileSync(join(archive,receiptName(run,p.id)))) &&
        original.audioHash===sha(readFileSync(path+'.original.mp3')) &&
        next.audioHash===sha(readFileSync(path+'.mp3')) && r.receipt===sha(readFileSync(path+'.json')) &&
        next.historyId!==original.historyId && next.historyId===r.historyId &&
        row.historyId===selected.historyId && row.audioHash===selected.audioHash &&
        isDeepStrictEqual(row.bill,selected.bill) && integer(next.bill.cost),
        'Конфликт оплаченных попыток EL-015');
      extras.push(next);
    }
    if(row.review) {
      const archiveFile=join(archive,receiptName(run,p.id));
      check(sha(readFileSync(archiveFile))===row.review.receipt,'Изменён ответ EL-014 '+p.id);
    }
    check(!gap && row.id===p.id && integer(original.bill.cost) && original.bill.spent===charged+original.bill.cost,
      'Нарушена последовательность оплаченных сегментов '+p.id);
    histories.add(original.historyId);
    charged=original.bill.spent;
  }
  let bill=old?.bill;
  for(const extra of extras.sort((a,b)=>a.bill.spent-b.bill.spent || b.bill.cost-a.bill.cost)) {
    check(!gap && !histories.has(extra.historyId) && extra.bill.spent===charged+extra.bill.cost && extra.bill.spent<=(input.approvedBudget??extra.bill.budget),
      'Нарушена история расходов EL-015');
    histories.add(extra.historyId);
    charged=extra.bill.spent;
    bill=extra.bill;
  }
  const jobs=pieces.map(p=>{
    const match=[...records.entries()].find(([,d])=>d.hash===p.hash);
    if(match) records.delete(match[0]);
    if(match?.[1].residual) check(match[0]===p.id && match[1].residual.project===input.hash,
      'Нужна новая индивидуальная проверка EL-016 для изменённого проекта');
    const reuse=p.id===force?undefined:match;
    const base=join(work,p.id);
    if(review?.residual && review.id===p.id) {
      const row=checkedEntry(base+'.json');
      check(row.deferred.project===input.hash && !input.muteTailMs?.[review.hash!] &&
        !existsSync(pending) && isDeepStrictEqual(input,inputs(dir)),'Изменился проект EL-016');
    }
    const held=deferredPair(folder,base,p,run,input.approvedBudget,review);
    if(held) {
      waiting.push(p.id);
      if(!bill || bill.spent<held.spent) bill=held;
      return {p,reuse,held,ready:undefined};
    }
    const ready=current(base+'.mp3',base+'.json',{...input,text:p.text,hash:p.hash});
    if (ready) {
      check(ready.hash===p.hash && (ready.entry.run===run ||
        (staged.length===files.length && ready.entry.run===unmixedRun) ||
        ready.entry.historyId===reuse?.[1].historyId),'Возобновите с прежним текстом, настройками и флагами');
      if(!bill || bill.spent<ready.bill.spent) bill=ready.bill;
    }
    console.log(p.id,[...p.text].length,ready?'готов':reuse?'повторное использование':'генерация');
    return {p,reuse,ready};
  });
  if(review) {
    console.log('Ожидают проверки:',waiting);
    return;
  }
  if(replace) {
    const job=jobs.find(j=>j.p.id===replace.id);
    check(job?.held && bill && !gap && bill.spent===charged && jobs.every(j=>j.ready || j.held),
      'EL-015 требует завершения основного синтеза и сегмента из очереди');
    const base=join(work,replace.id);
    const row=checkedEntry(base+'.json');
    check(!row.replacement && row.deferred.project===input.hash,'Замена уже использована или изменился проект');
    check((input.approvedBudget??bill.budget)===row.bill.budget && jobs.every(j=>!j.ready || j.ready.entry.id===j.p.id),
      'Изменился бюджет или порядок сегментов EL-015');
    await generate(dir,input,folder,pending,base+'.mp3',base+'.json',undefined,bill,dry,undefined,
      {...job.p,run},undefined,true,{row,permit:replace.permit});
    return;
  }
  const sameMix=input.mastering===undefined || input.mastering===!!old?.entry.mastering;
  if (!force && sameMix && old?.hash===input.hash && !staged.length && jobs.every(j=>j.reuse)) {
    console.log('Валидный результат уже существует. Расход 0');
    return;
  }
  const counts=jobs.filter(j=>!j.held&&!j.ready&&!j.reuse).map(j=>[...j.p.text].length);
  if(counts.length) {
    const preview=await generate(dir,input,folder,pending,audio,manifest,old,bill,true,confirmation,undefined,counts);
    if(!bill && preview) bill={...preview,spent:0};
  }
  if(dry) return;
  check(bill,'Нет подтверждённого бюджета');
  mkdirSync(work,{recursive:true});
  for(const {p,reuse,ready,held} of jobs) {
    if(ready || held) continue;
    const base=join(work,p.id);
    if(reuse) {
      const [id,data]=reuse;
      copyFileSync(join(library,id+'.mp3'),base+'.mp3');
      if(id===p.id) copyFileSync(join(library,id+'.json'),base+'.json');
      else writeEntry(base+'.json',{...data,id:p.id});
    } else {
      await generate(dir,input,folder,pending,base+'.mp3',base+'.json',undefined,bill,false,undefined,{...p,run},undefined,defer);
      const saved=checkedEntry(base+'.json');
      if(saved.deferred) waiting.push(p.id);
      bill=saved.bill;
    }
  }
  check(isDeepStrictEqual(input,inputs(dir)) && current(audio,manifest,input)?.checksum===old?.checksum,
    'Во время сборки изменились исходники');
  check(!waiting.length,'Сборка заблокирована EL-014: '+waiting.join(', '));
  check(!existsSync(lock) && !existsSync(pending),'Незавершённое списание');
  for(const p of pieces) {
    const base=join(work,p.id);
    const pair=current(base+'.mp3',base+'.json',{...input,text:p.text,settings:p.settings,hash:p.hash});
    check(pair?.hash===p.hash && pair.entry.id===p.id && !pair.entry.deferred,'Не готов '+p.id);
  }
  const state:Snapshot=JSON.parse(read(checkpoint));
  validateState(state);
  check(bill && state.fingerprint===client().fingerprint && bill.spent<=(input.approvedBudget??bill.budget),
    'Проверьте финансовый реестр перед сборкой');
  check(!existsSync(lock) && !existsSync(pending) && !existsSync(checkpoint+'.tmp'),
    'Изменилось состояние перед сборкой');
  const tmp=join(folder,'.narration-assembly.mp3');
  const result=assemble(work,tmp,input,pieces);
  mkdirSync(pending);
  writeFileSync(join(pending,'request.json'),JSON.stringify({run}),{flag:'wx'});
  renameSync(tmp,join(pending,'new0'));
  writeEntry(join(pending,'new1'),{hash:input.hash,settings:input.settings,bill,
    audioHash:sha(readFileSync(join(pending,'new0'))),...result});
  renameSync(work,join(pending,'new2'));
  publish(pending,audio,manifest,library);
  console.log({spent:bill!.spent,duration:result.decodedDuration,joins:result.joins});
}

async function confirmCharge(api:Api, state:Snapshot, historyId:string, requestId:string|null, model:string, cost:number) {
  const {data:h}=await api('history/'+historyId);
  // History counters may start at a stale value. Require identity, delta and live account reconciliation.
  check(h.history_item_id===historyId && h.model_id===model &&
    (requestId ? h.request_id===requestId : h.character_count_change_from===state.accountUsed) &&
    h.character_count_change_to-h.character_count_change_from===cost,'История не подтверждает списание');
  const {after,updated}=await settle(api,state,cost);
  console.log({after,estimatedKeyRemaining:keyRemaining(updated)});
  save(updated);
}

// Both the live call and --recover finish from the same durable receipt. No POST here.
async function recover(dir:string, pending:string, folder:string, reviewed?:string, wordMs?:number,defer=false) {
  const receipt=join(pending,'response.json'), record=join(pending,'request.json');
  const staged=join(pending,'new0'), manifest=join(pending,'new1');
  const installed=join(pending,'installed.json');
  if(existsSync(installed)) {
    const done=checkedEntry(installed);
    check(done.id===null || /^\d{3,}$/.test(done.id),'Неизвестная запись');
    const base=done.id ? join(folder,'.narration-work',done.id) : join(folder,'Narration');
    const meta=done.id ? base+'.json' : join(folder,'Alignment.json');
    check(sha(readFileSync(base+'.mp3'))===done.audio && sha(read(meta))===done.meta &&
      sha(read(checkpoint))===done.state,'Сверьте опубликованные материалы');
    for(const path of [staged,manifest,receipt,join(pending,'installing'),record]) if(existsSync(path)) unlinkSync(path);
    if(existsSync(lock)) {
      check(sha(read(lock))===done.lock,'Изменилась блокировка');
      unlinkSync(lock);
    }
    unlinkSync(installed);
    rmdirSync(pending);
    return;
  }
  if(!existsSync(lock)) {
    if(existsSync(pending) && !readdirSync(pending).length) rmdirSync(pending);
    check(!existsSync(pending),'Проверьте незавершённую публикацию');
    console.log('Нет незавершённого списания');
    return;
  }
  const api=client(), source=inputs(dir);
  check(existsSync(record) && existsSync(checkpoint),'Нет запроса для сверки');
  const request=JSON.parse(read(record)), job=JSON.parse(read(lock));
  const state:Snapshot=JSON.parse(read(checkpoint));
  check(request.hash===job.hash && state.fingerprint===api.fingerprint &&
    (!request.sourceHash || request.sourceHash===source.hash),'Нельзя подтвердить принадлежность операции');
  const raw=existsSync(receipt) ? checkedEntry(receipt) : undefined;
  check(!reviewed || raw,'Для ручной проверки нужен полный ответ');
  const legacyEntry=raw ? undefined : checkedEntry(manifest);
  const data=raw?.entry ?? legacyEntry;
  check(data.hash===request.hash && data.started===request.started,'Другой оплаченный ответ');
  let target=join(folder,'Narration.mp3'), meta=join(folder,'Alignment.json'), text=source.text;
  if(source.segmented) {
    check(/^\d{3,}$/.test(data.id),'Неизвестный сегмент');
    const old=current(target,meta,source);
    const known=(old?.entry.joins??[]).map((j:any)=>{
      const d=checkedEntry(join(folder,'Segments',j.id+'.json'));
      return {speaker:d.speaker,text:d.timing.alignment.characters.join('')};
    });
    const part=divide(source,known).find(p=>p.id===data.id);
    check(part && part.hash===data.hash && isDeepStrictEqual(part.settings,data.settings) &&
      isDeepStrictEqual(part.context,data.context),'Сегмент изменился');
    text=part.text;
    const base=join(folder,'.narration-work',data.id);
    target=base+'.mp3';
    meta=base+'.json';
  } else {
    check(!data.id && data.hash===source.hash && isDeepStrictEqual(source.settings,data.settings),
      'Изменился сценарий или настройки');
  }
  const b=data.bill;
  check(!request.permit || (raw && source.segmented && /^[a-f0-9]{64}$/.test(data.run)),
    'Нет исходных данных замены EL-015');
  const path=request.permit && attemptPath(folder,data.run,data.id);
  const original=path && checkedEntry(path+'.original.json');
  if(request.permit) {
    check(original.run===data.run && original.id===data.id && original.hash===data.hash &&
      original.deferred.project===source.hash && original.historyId!==data.historyId &&
      sha(readFileSync(path+'.original.mp3'))===original.audioHash &&
      sha(readFileSync(join(folder,'Receipts',receiptName(data.run,data.id))))===original.deferred.receipt &&
      request.permit===permitFor(dir,original,b.estimate,b.budget) &&
      b.budget===(source.approvedBudget??original.bill.budget),'Конфликт замены EL-015');
  }
  check(integer(b.cost) && b.cost<=b.estimate && b.cost>=Math.floor(b.count*b.rate*b.voiceRate) &&
    b.count===[...text].length && b.spent===request.estimate.spent+b.cost && b.spent<=b.budget &&
    Object.keys(request.estimate).every(k=>k==='spent' || request.estimate[k]===b[k]) &&
    identifier(data.historyId) && (data.requestId===null || identifier(data.requestId)),
    'Нужна сверка стоимости и остатка');
  const paid=b.before===state.quota-state.accountUsed+b.cost;
  const before=paid ? {...state,used:state.used-b.cost,apiUsed:state.apiUsed-b.cost,accountUsed:state.accountUsed-b.cost} : state;
  check(b.before===before.quota-before.accountUsed && (!paid || request.stateHash) &&
    (!request.stateHash || request.stateHash===sha(JSON.stringify(before))), 'Сверьте финансовую точку отсчёта');
  await confirmCharge(api,before,data.historyId,data.requestId,source.settings.modelId,b.cost);
  // Recreate only derived files. Never repair a conflicting copy or alter a paid recording.
  if(raw) {
    check(typeof raw.response?.audio_base64==='string','Неполный аудиоответ');
    const bytes=Buffer.from(raw.response.audio_base64,'base64');
    check(bytes.length && sha(bytes)===data.audioHash,'Повреждён ответ');
    if(!existsSync(staged)) writeFileSync(staged,bytes,{flag:'wx',flush:true});
    check(sha(readFileSync(staged))===data.audioHash,'Повреждено аудио');
    if(path) {
      preserve(path+'.json',receipt);
      preserve(path+'.mp3',staged);
    }
    let timing, deferred;
    try {
      timing=validate(staged,data.settings.outputFormat,text,raw.response.alignment,
        raw.response.normalized_alignment,data.settings.language,reviewed,wordMs);
    } catch(error) {
      if((!defer && !path) || reviewed || !source.segmented || !/^[a-f0-9]{64}$/.test(data.run) || !data.id || !(error instanceof Stop) ||
        !localEnd(error,raw,text,staged)) throw error;
      const paidState:Snapshot=JSON.parse(read(checkpoint));
      deferred={project:source.hash,text,reason:error.message,receipt:sha(readFileSync(receipt)),
        key:paidState.fingerprint,reset:paidState.reset,accountUsed:paidState.accountUsed,
        apiUsed:paidState.apiUsed,used:paidState.used,attempts:[]};
      console.log(data.id,'Требует проверки',error.message);
    }
    if(!path && (reviewed || deferred)) {
      const archive=join(folder,'Receipts'), saved=join(archive,reviewed ? reviewed+'.json' : receiptName(data.run,data.id));
      mkdirSync(archive,{recursive:true});
      const original=readFileSync(receipt);
      check(isDeepStrictEqual(checkedEntry(receipt),raw),'Ответ изменён');
      if(!existsSync(saved)) writeFileSync(saved,original,{flag:'wx',flush:true});
      check(readFileSync(saved).equals(original),'Не сохранён исходный ответ');
    }
    let entry=deferred ? {...data,deferred} : {...data,timing};
    if(path) {
      const replacement={originalId:original.historyId,historyId:data.historyId,
        receipt:sha(readFileSync(receipt)),permit:request.permit,...(deferred?{error:deferred.reason}:{})};
      const {checksum,...prior}=original;
      entry={...(deferred?prior:entry),replacement};
    }
    if(!existsSync(manifest)) writeEntry(manifest,entry);
    check(isDeepStrictEqual(checkedEntry(manifest),entry),'Конфликт сохранённой разметки');
  } else {
    current(staged,manifest,{...source,text,hash:data.hash});
  }
  check(isDeepStrictEqual(source,inputs(dir)) && isDeepStrictEqual(JSON.parse(read(lock)),job),'Изменился проект или блокировка');
  // Keep the receipt and staged pair until both destination files are installed.
  const candidate=checkedEntry(manifest);
  const failed=!!candidate.replacement?.error;
  const files=[target,meta], candidates=[failed?path+'.original.mp3':staged,manifest];
  if(!existsSync(join(pending,'installing'))) {
    check(path ? isDeepStrictEqual(checkedEntry(meta),original) && sha(readFileSync(target))===original.audioHash :
      current(target,meta,source)?.checksum===request.prior,'Изменился прежний результат');
    writeFileSync(join(pending,'installing'),'',{flag:'wx',flush:true});
  }
  for(const [i,file] of files.entries()){
    if(path) {
      const digest=sha(readFileSync(file));
      check(digest===sha(readFileSync(path+(i?'.original.json':'.original.mp3'))) ||
        digest===sha(readFileSync(candidates[i])),'Неизвестная версия при установке EL-015');
    }
    if(failed && i===0) continue;
    const tmp=join(pending,'install'+i);
    if(!existsSync(tmp)) copyFileSync(candidates[i],tmp);
    check(sha(readFileSync(tmp))===sha(readFileSync(candidates[i])),'Повреждена копия при установке');
    renameSync(tmp,file);
  }
  check(sha(readFileSync(target))===candidate.audioHash && read(meta)===read(manifest),'Ошибка публикации');
  writeEntry(installed,{id:data.id??null,audio:candidate.audioHash,meta:sha(read(meta)),
    state:sha(read(checkpoint)),lock:sha(read(lock))});
  await recover(dir,pending,folder);
  const saved=checkedEntry(meta);
  console.log({id:data.id,...(saved.deferred?{status:'Требует проверки'}:{duration:saved.timing.duration}),
    spent:b.spent,remaining:b.budget-b.spent});
}

async function main() {
  const args = process.argv.slice(2);
  const defer=args.at(-1)==='--defer';
  if(defer) {
    args.pop();
    check(args.length===2 || (args.length===3 && args[2]==='--recover'),'Неверный режим EL-014');
  }
  const batch=args[2]==='--resolve';
  let id:string|undefined;
  if(batch) {
    args[2]='--recover';
    if(args.length>3) {
      id=args.splice(3,1)[0];
      check(/^\d{3,}$/.test(id) && args.length>=5,'Укажите номер и подтверждение');
    }
  }
  let residual:Residual|undefined;
  let reviewed:string|undefined;
  if(batch && id && args[3]==='--verified-residual') {
    check(args.length===10 && args[9]==='--complete-clean' &&
      args.slice(4,7).every(s=>/^[a-f0-9]{64}$/.test(s)) && args.slice(7,9).every(s=>/^[1-9]\d*$/.test(s)),
      'Нужны run, SHA-256 MP3 и ответа, граница речи (мс), отсчёты PCM и --complete-clean');
    reviewed=args[5];
    residual={run:args[4],receipt:args[6],speechMs:Number(args[7]),samples:Number(args[8])};
    args.splice(3);
  }
  const heardDecay=!!(batch && id && args.length===5 && args[3]==='--reviewed-decay');
  let wordMs:number|undefined;
  if(args[0]==='--project' && args[2]==='--recover' &&
    ((args.length===5 && (args[3]==='--complete-ending' || heardDecay)) || (args.length===6 && args[3]==='--reviewed-tail'))){
    if(args[3]==='--reviewed-tail'){
      check(/^[1-9]\d*$/.test(args[5]),'Укажите конец слова в миллисекундах');
      wordMs=Number(args[5]);
    }
    reviewed=args[4].toLowerCase();
    check(/^[a-f0-9]{64}$/.test(reviewed),'Укажите SHA-256 прослушанного MP3');
    args.splice(3);
  }
  const dry = args.includes('--dry-run');
  check(args.filter(x => x === '--dry-run').length <= 1, 'Повтор флага --dry-run');
  const recovery=args.length===3 && args[2]==='--recover';
  const params = args.filter(x => x !== '--dry-run' && !(recovery && x==='--recover'));
  let replace:Replacement|undefined;
  if(params[2]==='--replace-deferred') {
    check(!defer && /^\d{3,}$/.test(params[3]) && (dry ? params.length===4 :
      params.length===6 && params[4]==='--authorize-once' && /^[a-f0-9]{64}$/.test(params[5])),
      'Нужны --dry-run или одноразовое разрешение --authorize-once');
    replace={id:params[3],permit:params[5]};
    params.splice(2);
  }
  let force: string|undefined;
  if (params.length === 4 && params[2] === '--regenerate') {
    force = params[3];
    check(/^\d{3,}$/.test(force), 'Укажите номер сегмента, например 002');
    params.splice(2);
  }
  let confirmation: Confirmation | undefined;
  if (dry && params.length === 6 && params[2] === '--confirm-limit' && params[4] === '--used') {
    const unlimited=params[3]==='unlimited';
    check((unlimited || /^\d+$/.test(params[3])) && /^\d+$/.test(params[5]), 'Укажите целый лимит или unlimited и целый расход');
    confirmation = [unlimited ? null : Number(params[3]),Number(params[5])];
    params.splice(2);
  }
  check(params.length === 2 && params[0] === '--project' && params[1],
    'npm run narration -- --project "..." [--dry-run]');
  check(!batch || (recovery && (!id || reviewed)),'Неверный режим проверки');
  const dir = resolve(params[1]);
  const folder = join(dir,'Audio'), pending = join(folder,'.narration-pending');
  const audio = join(folder,'Narration.mp3'), manifest = join(folder,'Alignment.json');
  if(recovery && existsSync(lock) && existsSync(checkpoint+'.tmp')) {
    check(!existsSync(legacy) && !existsSync(legacy+'.pending') && !existsSync(legacy+'.tmp'),'Конфликт миграции');
    validateState(JSON.parse(read(checkpoint)));
  } else migrate();
  if (recovery && !batch) {
    await recover(dir,pending,folder,reviewed,wordMs,defer);
    return;
  }
  check(!existsSync(lock),'Незавершённое списание в студии');
  check(!existsSync(pending), 'Есть незавершённая операция. Сверьте историю и файлы перед повтором');
  const input = inputs(dir);
  const {text, settings: s, hash} = input;
  console.log({hash, dry});
  const old = current(audio, manifest, input);
  check(input.segmented || (!batch && !defer && !existsSync(join(folder,'.narration-work'))),'Нужен посегментный режим');
  if (input.segmented) {
    await segmented(dir,input,folder,audio,manifest,old,dry,force,confirmation,defer,batch?{id,heardDecay,hash:reviewed,ms:wordMs,residual}:undefined,replace);
  } else {
    check(!replace && !force && !existsSync(join(folder,'Segments')), 'Проверьте режим segmented');
    if (old?.hash === hash) {
      check(!confirmation, 'Для сверки лимита используйте проект с предстоящей генерацией');
      console.log('Валидный результат уже существует. Расход 0');
    } else await generate(dir,input,folder,pending,audio,manifest,old,old?.bill,dry,confirmation);
  }
}

type Part = {id:string; context:{previous_text?:string; next_text?:string}; run:string};
async function generate(dir:string, source:Input, folder:string, pending:string, audio:string, manifest:string,
    old:ReturnType<typeof current>, previous:Bill|undefined, dry:boolean, confirmation?:Confirmation,
    part?:Part & Piece, batch?:number[],defer=false,replacement?:{row:any;permit?:string}) {
  const s=part?.settings ?? source.settings;
  const {text,hash} = part ?? source;
  const input = {...source,text,hash,settings:s};
  const api = client();
  const snapshot = () => existsSync(checkpoint) ? read(checkpoint) : '';
  const initial = snapshot();
  const {state,estimate} = await plan(api, input, previous,confirmation,batch);
  check(['ffmpeg','ffprobe'].every(name => existsSync('node_modules/@remotion/compositor-win32-x64-msvc/'+name+'.exe')),
    'Нет комплектных FFmpeg и FFprobe');
  if(replacement) {
    const {row,permit}=replacement;
    const token=permitFor(dir,row,estimate.estimate,estimate.budget);
    console.log('EL-015',row.run,row.id,row.historyId,'1 запрос, максимум',estimate.estimate,'кредитов',token);
    check(dry || permit===token,'Разрешение EL-015 не соответствует плану');
  }
  if (dry && !confirmation) return estimate;
  writeFileSync(lock,JSON.stringify({hash,at:new Date().toISOString()}),{flag:'wx',flush:true});
  if (initial !== snapshot()) {
    unlinkSync(lock);
    throw new Stop('Параллельно изменился расход ключа');
  }
  if (confirmation) {
    save(state);
    unlinkSync(lock);
    return;
  }
  // Persist any reconciled external usage before recording the recovery hash.
  if(!isDeepStrictEqual(JSON.parse(initial),state)) save(state);
  mkdirSync(folder,{recursive:true});
  mkdirSync(pending);
  if(replacement) {
    const row=replacement.row;
    check(part && isDeepStrictEqual(source,inputs(dir)) && isDeepStrictEqual(checkedEntry(manifest),row) &&
      sha(readFileSync(audio))===row.audioHash && row.run===sha(JSON.stringify([source.hash,
        current(join(folder,'Narration.mp3'),join(folder,'Alignment.json'),source)?.checksum,undefined])),
      'Изменился исходный запуск EL-015');
    const path=attemptPath(folder,row.run,row.id);
    check(sha(readFileSync(join(folder,'Receipts',receiptName(row.run,row.id))))===row.deferred.receipt,
      'Изменился оригинал EL-014');
    copyFileSync(manifest,path+'.original.json',constants.COPYFILE_EXCL);
    copyFileSync(audio,path+'.original.mp3',constants.COPYFILE_EXCL);
    preserve(path+'.original.json',manifest);
    preserve(path+'.original.mp3',audio);
  } else check(isDeepStrictEqual(source,inputs(dir)) && current(audio,manifest,input)?.checksum === old?.checksum,
    'Во время проверки изменились данные проекта');
  const started = new Date().toISOString();
  writeFileSync(join(pending,'request.json'), JSON.stringify({hash,started,estimate,permit:replacement?.permit,sourceHash:source.hash,prior:old?.checksum,stateHash:sha(JSON.stringify(state))}), {flag:'wx',flush:true});
  const {data, headers} = await api(`text-to-speech/${s.voiceId}/with-timestamps?output_format=${s.outputFormat}`, {
    text, ...part?.context, model_id:s.modelId, language_code:s.language,
    voice_settings:{stability:s.stability, similarity_boost:s.similarityBoost},
  });
  const elapsedMs = Date.now()-Date.parse(started);
  const historyId = headers.get('history-item-id');
  const charge = headers.get('character-cost');
  const cost = charge && /^\d+$/.test(charge) ? Number(charge) : null;
  const bill={...estimate,cost,spent:cost===null?null:estimate.spent+cost};
  const entry={hash,settings:s,...(part?{id:part.id,speaker:part.speaker,context:part.context,run:part.run}:{}),
    audioHash:typeof data?.audio_base64==='string'?sha(Buffer.from(data.audio_base64,'base64')):null,
    started,elapsedMs,historyId,requestId:headers.get('request-id'),bill};
  writeEntry(join(pending,'response.json'),{entry,charge,response:data});
  console.log({historyId,cost});
  await recover(dir,pending,folder,undefined,undefined,defer);
}

if(import.meta.main) main().catch(error => {
  console.error(error instanceof Stop ? error.message : 'Ошибка файлов, конфигурации, сети или проверки аудио');
  console.error('Автоповтора нет. При наличии .pending или .narration-pending проверьте списание и материалы.');
  process.exitCode = 1;
});
