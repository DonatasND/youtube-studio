import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync} from 'node:fs';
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
function inputs(dir: string) {
  const project = JSON.parse(read(join(dir, 'Project.json')));
  const n = project?.narration;
  check(n && (!project.audio || project.audio === 'Audio/Narration.mp3'), 'Проверьте narration и audio в Project.json');
  const {provider, voiceId, modelId, language, outputFormat, stability, similarityBoost,
    quote, approvedBudget, ...extra} = n;
  check(!Object.keys(extra).length && provider === 'elevenlabs' && identifier(voiceId) &&
    identifier(modelId) && typeof language === 'string' && /^[a-z]{2}$/.test(language) &&
    ['mp3_44100_128','mp3_44100_96','mp3_44100_64','mp3_44100_32','mp3_22050_32'].includes(outputFormat)
    && unit(stability) && unit(similarityBoost), 'Недопустимые параметры narration');
  check(approvedBudget === undefined || integer(approvedBudget), 'Некорректный approvedBudget');
  const settings: Settings = {provider, voiceId, modelId, language, outputFormat, stability, similarityBoost};
  const text = read(join(dir, 'Script.md'));
  check(/\p{L}/u.test(text) && !/[\u0000-\u0008\u000b-\u001f\ufeff]/u.test(text.replaceAll('\r\n','\n'))
    && !/^\s*(?:#{1,6}\s|```|---$)/m.test(text), 'Нужен чистый текст Script.md без заголовков и служебных символов');
  const hash = sha(JSON.stringify({text, settings, endpoint: 'v1/with-timestamps'}));
  return {text, settings, hash, quote: quote as Quote, approvedBudget: approvedBudget as number | undefined};
}
type Input = ReturnType<typeof inputs>;

type Raw = {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]};
function timing(raw: Raw, duration: number) {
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
  check(Math.abs(delta) <= 0.1 && chars.join('').trim(), 'Длительность расходится с метками более чем на 100 мс');
  return {text: chars.join(''), starts, ends, offsets, delta};
}

function validate(file: string, format: string, script: string, alignment: Raw, normalized: Raw, language: string) {
  const bin = 'node_modules/@remotion/compositor-win32-x64-msvc/';
  const probe = JSON.parse(execFileSync(bin+'ffprobe.exe', ['-v','error','-show_streams','-of','json',file],
    {windowsHide:true, stdio: 'pipe'}).toString());
  const stream = probe.streams[0];
  const duration = Number(stream?.duration);
  check(probe.streams.length === 1 && positive(duration) && stream.codec_name === 'mp3' &&
    format === `mp3_${stream.sample_rate}_${Number(stream.bit_rate)/1000}`, 'Неверный формат MP3');
  execFileSync(bin+'ffmpeg.exe', ['-v','error','-xerror','-i',file,'-f','null','-'], {stdio:'pipe', windowsHide:true});
  const {text, starts, ends, offsets, delta} = timing(alignment, duration);
  const norm = timing(normalized, duration);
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
    const response = await fetch('https://api.elevenlabs.io/v1/'+path, {
      method: body ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(body ? 600000 : 20000),
      headers: {'xi-api-key': key, 'Content-Type':'application/json','Cache-Control':'no-cache'},
      body: body ? JSON.stringify(body) : undefined,
    });
    check(response.ok, 'ElevenLabs HTTP '+response.status);
    return {data: await response.json(), headers: response.headers};
  };
  return Object.assign(api, {fingerprint: sha(key)});
}
type Api = ReturnType<typeof client>;
function balance(s: any) {
  check(integer(s.character_limit) && integer(s.character_count), 'Нет данных баланса');
  return s.character_limit - s.character_count;
}

// One local checkpoint for the studio. Never add a history charge to a balance delta.
const checkpoint = 'System/Cache/ElevenLabs.json';
const lock = checkpoint+'.pending';
type Snapshot = {
  fingerprint: string; tier: string; reset: number; quota: number; limit: number;
  used: number; accountUsed: number; apiUsed: number; since: number;
};
function save(state: Snapshot) {
  writeFileSync(checkpoint+'.tmp', JSON.stringify(state), {flag:'wx',flush:true});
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
async function reconcile(api: Api, sub: any, confirmation?: number[]) {
  check(!existsSync(lock), 'Незавершённое списание в студии');
  const prior: Snapshot | undefined = existsSync(checkpoint) ? JSON.parse(read(checkpoint)) : undefined;
  const since = confirmation ? (Math.floor(Date.now()/86400000)-32)*86400000 : prior?.since;
  check(since && integer(since), 'Сначала подтвердите лимит и уже использованные кредиты ключа');
  const apiUsed = await usage(api,since);
  const accountUsed = sub.character_count;
  if (confirmation) {
    const [limit,used] = confirmation;
    const state = {fingerprint:api.fingerprint, tier:sub.tier, reset:sub.next_character_count_reset_unix,
      quota:sub.character_limit, accountUsed, used, limit, since, apiUsed};
    period(state,sub);
    check(integer(limit) && limit > 0 && integer(used) && used <= limit, 'Проверьте лимит и расход');
    if (prior && prior.fingerprint === state.fingerprint && prior.reset === state.reset) {
      const sameWindow = prior.since === since;
      check(used >= prior.used + Math.max(0,accountUsed-prior.accountUsed,sameWindow ? apiUsed-prior.apiUsed : 0),
        'Нельзя уменьшить уже учтённый расход в том же периоде');
    }
    return state;
  }
  check(prior && prior.fingerprint === api.fingerprint, 'Изменился ключ');
  period(prior,sub);
  const delta = accountUsed-prior.accountUsed;
  check(integer(prior.used) && integer(prior.limit) && integer(delta) && integer(apiUsed-prior.apiUsed) &&
    apiUsed-prior.apiUsed === delta, 'Изменение баланса и статистика API не согласованы');
  return {...prior, accountUsed, apiUsed, used:prior.used+delta};
}
async function settle(api: Api, state: Snapshot, cost: number) {
  // Subscription reads can lag behind history. Only GET is polled.
  for (const wait of [0,5000,15000,20000,25000,30000,30000,30000]) {
    if (wait) await new Promise(resolve => setTimeout(resolve,wait));
    const {data: sub} = await api('user/subscription');
    period(state,sub);
    const after = balance(sub);
    const delta = sub.character_count-state.accountUsed;
    if (!delta && cost) continue;
    check(delta === cost, 'Изменение баланса не совпадает со списанием');
    return {after, updated:{...state, accountUsed:sub.character_count, used:state.used+cost, apiUsed:state.apiUsed+cost}};
  }
  throw new Stop('Баланс не обновился. Сверьте списание вручную');
}

async function plan(api: Api, input: Input, previous?: Bill, confirmation?: number[]) {
  const {quote: q, settings: s, text, approvedBudget} = input;
  const {data: models} = await api('models');
  const model = models.find((m: any) => m.model_id === s.modelId);
  const {data: voice} = await api('voices/'+s.voiceId);
  const {data: sub} = await api('user/subscription');
  const before = balance(sub);
  const count = [...text].length;
  const max = sub.tier === 'free' ? model?.max_characters_request_free_user : model?.max_characters_request_subscribed_user;
  check(model?.can_do_text_to_speech && !model.requires_alpha_access && count <= max &&
    model.languages.some((l: any) => l.language_id === s.language), 'Модель, язык или длина недоступны');
  check(voice.voice_id === s.voiceId && (!voice.available_for_tiers?.length || voice.available_for_tiers.includes(sub.tier))
    && !voice.sharing?.disable_at_unix && (voice.category !== 'professional' ||
      voice.high_quality_base_model_ids?.includes(s.modelId)), 'Голос недоступен для выбранной модели');
  const voiceRate = voice.sharing?.rate ?? (voice.category === 'premade' ? 1 : undefined);
  const rates = model.model_rates;
  console.log({tier: sub.tier, before, count, voiceRate, rates});
  // The API model multiplier isn't the account's effective credits per character.
  check(q && q.tier === sub.tier && q.modelId === s.modelId && positive(q.creditsPerCharacter) &&
    positive(voiceRate) && q.voiceMultiplier === voiceRate && positive(q.modelMultiplier) &&
    q.modelMultiplier === rates?.character_cost_multiplier && rates.cost_discount_multiplier === 1,
    'Нет подтверждения тарификации или изменились условия');
  check(sub.can_extend_character_limit === false && ['active','free'].includes(sub.status), 'Проверьте подписку и перерасход');
  const estimate = Math.ceil(count * q.creditsPerCharacter * voiceRate);
  const base = previous?.base ?? estimate;
  const reserve = Math.ceil(base / 5);
  const budget = approvedBudget ?? previous?.budget ?? base + reserve;
  const spent = previous?.spent ?? 0;
  const state = await reconcile(api,sub,confirmation);
  const estimatedKeyRemaining = state.limit-state.used;
  console.log({estimate, base, reserve, budget, spent, estimatedKeyRemaining, apiUsed:state.apiUsed, reset:state.reset});
  check(integer(estimate) && estimate > 0 && integer(budget) && estimate + spent <= budget, 'Превышен бюджет выпуска');
  check(before >= estimate && integer(estimatedKeyRemaining) && estimatedKeyRemaining >= estimate, 'Недостаточно баланса или лимита ключа');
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
    check(isDeepStrictEqual(t, validate(audio, input.settings.outputFormat, input.text,
      t.alignment, t.normalized_alignment, input.settings.language)), 'Не пройдена проверка сохранённой разметки');
  }
  return {hash: entry.hash as string, bill: b as Bill, checksum};
}

// Publish the manifest last. The exclusive pending directory also survives process termination.
function publish(pending: string, audio: string, manifest: string) {
  const files = [audio, manifest];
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
  for (const file of moved) unlinkSync(join(pending,'old'+files.indexOf(file)));
  unlinkSync(join(pending,'request.json'));
  rmdirSync(pending);
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry-run');
  check(args.filter(x => x === '--dry-run').length <= 1, 'Повтор флага --dry-run');
  const params = args.filter(x => x !== '--dry-run');
  let confirmation: number[] | undefined;
  if (dry && params.length === 6 && params[2] === '--confirm-limit' && params[4] === '--used') {
    check(/^\d+$/.test(params[3]) && /^\d+$/.test(params[5]), 'Нужны целые кредиты');
    confirmation = [Number(params[3]),Number(params[5])];
    params.splice(2);
  }
  check(params.length === 2 && params[0] === '--project' && params[1],
    'npm run narration -- --project "..." [--dry-run]');
  const dir = resolve(params[1]);
  const folder = join(dir,'Audio'), pending = join(folder,'.narration-pending');
  const audio = join(folder,'Narration.mp3'), manifest = join(folder,'Alignment.json');
  check(!existsSync(pending), 'Есть незавершённая операция. Сверьте историю и файлы перед повтором');
  const input = inputs(dir);
  const {text, settings: s, hash} = input;
  console.log({hash, dry});
  const old = current(audio, manifest, input);
  if (old?.hash === hash) {
    check(!confirmation, 'Для сверки лимита используйте проект с предстоящей генерацией');
    console.log('Валидный результат уже существует. Расход 0');
    return;
  }
  const api = client();
  const snapshot = () => existsSync(checkpoint) ? read(checkpoint) : '';
  const initial = snapshot();
  const {state,estimate} = await plan(api, input, old?.bill,confirmation);
  check(['ffmpeg','ffprobe'].every(name => existsSync('node_modules/@remotion/compositor-win32-x64-msvc/'+name+'.exe')),
    'Нет комплектных FFmpeg и FFprobe');
  if (dry && !confirmation) return;
  mkdirSync('System/Cache',{recursive:true});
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
  mkdirSync(folder,{recursive:true});
  mkdirSync(pending);
  check(isDeepStrictEqual(input,inputs(dir)) && current(audio,manifest,input)?.checksum === old?.checksum,
    'Во время проверки изменились данные проекта');
  const started = new Date().toISOString();
  writeFileSync(join(pending,'request.json'), JSON.stringify({hash,started,estimate}), {flag:'wx',flush:true});
  const {data, headers} = await api(`text-to-speech/${s.voiceId}/with-timestamps?output_format=${s.outputFormat}`, {
    text, model_id:s.modelId, language_code:s.language,
    voice_settings:{stability:s.stability, similarity_boost:s.similarityBoost},
  });
  const elapsedMs = Date.now()-Date.parse(started);
  const historyId = headers.get('history-item-id');
  const charge = headers.get('character-cost');
  const cost = Number(charge);
  console.log({historyId, cost: charge === null ? null : cost});
  const bytes = Buffer.from(data.audio_base64,'base64');
  const staged = join(pending,'new0');
  writeFileSync(staged,bytes,{flag:'wx',flush:true});
  const timing = validate(staged,s.outputFormat,text,data.alignment,data.normalized_alignment,s.language);
  const bill = {...estimate, cost: charge === null ? null : cost, spent: charge === null ? null : estimate.spent+cost};
  const entry = {hash, settings:s, audioHash:sha(bytes), started, elapsedMs, historyId,
    requestId:headers.get('request-id'), bill, timing};
  writeFileSync(join(pending,'new1'), JSON.stringify({...entry,checksum:sha(JSON.stringify(entry))}), {flag:'wx',flush:true});
  const expected = estimate.count * estimate.rate * estimate.voiceRate;
  check(charge && /^\d+$/.test(charge) && integer(cost) && bill.spent !== null &&
    historyId && identifier(historyId),
    'Неожиданное списание или нет подтверждения расходов');
  const {data: h} = await api('history/'+historyId);
  check(h.history_item_id === historyId && h.model_id === s.modelId &&
    h.character_count_change_from === state.accountUsed &&
    h.character_count_change_to - h.character_count_change_from === cost, 'История не подтверждает списание');
  const {after,updated} = await settle(api,state,cost);
  console.log({after,estimatedKeyRemaining:updated.limit-updated.used});
  save(updated);
  check(cost >= Math.floor(expected) && cost <= estimate.estimate, 'Расхождение тарификации. Сверьте ставку');
  check(isDeepStrictEqual(input,inputs(dir)) && current(audio,manifest,input)?.checksum === old?.checksum,
    'Во время генерации изменились данные проекта');
  publish(pending,audio,manifest);
  unlinkSync(lock);
  console.log({duration:timing.duration, spent:bill.spent, remaining:bill.budget-bill.spent});
}

main().catch(error => {
  console.error(error instanceof Stop ? error.message : 'Ошибка файлов, конфигурации, сети или проверки аудио');
  console.error('Автоповтора нет. При наличии .pending или .narration-pending проверьте списание и материалы.');
  process.exitCode = 1;
});
