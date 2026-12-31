import {mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync, copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawnSync, execFileSync} from 'node:child_process';

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewedTail, reviewedEnding, timing, muteReviewedTail} from './GenerateNarration.ts';
test('150 ms tail and bounded fade at quiet edge',()=>{
  const pcm=Buffer.alloc(600);
  pcm.writeInt16LE(200,298);
  pcm.fill(255,300);
  muteReviewedTail(pcm,1000,150);
  assert.equal(pcm.readInt16LE(298),100);
  assert(pcm.subarray(300).every(x=>x===0));
});
for(const [ms,index,value] of [[151,149,0],[150,149,256],[150,148,105],[150,100,104]])
  test('block unsafe tail '+[ms,index,value],()=>{
    const pcm=Buffer.alloc(600);
    pcm.writeInt16LE(value,index*2);
    assert.throws(()=>muteReviewedTail(pcm,1000,ms));
  });

const hash='a'.repeat(64);
const track=(text='Да.')=>({characters:[...text],character_start_times_seconds:[0,0.3,0.82],
  character_end_times_seconds:[0.3,0.82,1.13]});
const run=(a,b=track(),pcm=Buffer.alloc(1960),review=hash)=>
  reviewedEnding(a.characters.join(''),[a,b],1,pcm,1000,hash,review);

test('ordinary validation retains 100 ms boundary',()=>{
  const t=track();
  t.character_end_times_seconds[2]=1.1;
  timing(t,1,()=>false);
  t.character_end_times_seconds[2]=1.100001;
  assert.throws(()=>timing(t,1,()=>false));
});
for(const mark of '.?!…') test('derived ending '+mark,()=>{
  const a=track('Да'+mark), b=structuredClone(a);
  const [x,y]=run(a,b);
  assert.deepEqual(a,track('Да'+mark));
  assert.deepEqual(b,a);
  assert.deepEqual(x,y);
  assert.deepEqual(x.character_end_times_seconds,[0.3,0.82,0.98]);
  const result=timing(x,0.98,()=>false);
  assert.equal(result.text,'Да'+mark);
  assert.deepEqual(result.starts,[0,0.3,0.82]);
  assert.equal(result.delta,0);
});
for(const [name,edit] of Object.entries({
  overlap:t=>t.character_start_times_seconds[1]=0.2,
  negative:t=>t.character_end_times_seconds[1]=0.1,
  spokenOverrun:t=>t.character_end_times_seconds[1]=1.01,
  lateStart:t=>t.character_start_times_seconds[2]=0.99,
  longTail:t=>t.character_end_times_seconds[2]=2,
  invalid:t=>t.character_end_times_seconds[2]=NaN,
  missing:t=>t.character_end_times_seconds.pop(),
  normal:t=>t.character_end_times_seconds[2]=1.09,
})) test('reject '+name,()=>{
  const t=track(); edit(t);
  assert.throws(()=>run(t));
  assert.throws(()=>run(track(),t));
});
for(const text of ['Дам','Да,','Д..','Да ']) test('reject '+text,()=>assert.throws(()=>run(track(text),track(text))));
test('reject text mismatch',()=>assert.throws(()=>run(track(),track('Не.'))));
test('reject wrong hash',()=>assert.throws(()=>run(track(),track(),Buffer.alloc(1960),'b'.repeat(64))));
test('reject unconfirmed ending',()=>assert.throws(()=>run(track(),track(),Buffer.alloc(1960),'')));
test('reject nonquiet ending',()=>assert.throws(()=>run(track(),track(),Buffer.alloc(1960,1))));
function decay(levels=[100,12,3,1]) {
  const pcm=Buffer.alloc(1960);
  levels.forEach((level,k)=>{
    for(let i=0;i<20;i++) pcm.writeInt16LE(i%2?level:-level,1800+40*k+2*i);
  });
  return pcm;
}
const admitDecay=(pcm,b=track(),review=hash)=>reviewedEnding('Да.',[track(),b],1,pcm,1000,hash,review,true);
test('EL-012 decay requires explicit listening, preserves both tracks except final end',()=>{
  const pcm=decay(),original=track();
  assert.throws(()=>run(track(),track(),pcm));
  const expected=track();
  expected.character_end_times_seconds[2]=0.98;
  assert.deepEqual(admitDecay(pcm,original),[expected,expected]);
  assert.deepEqual(original,track());
  assert.throws(()=>admitDecay(pcm,track(),'b'.repeat(64)));
  const different=track();
  different.character_end_times_seconds[2]=1.14;
  assert.throws(()=>admitDecay(pcm,different));
});
for(const [name,levels] of Object.entries({
  cutoff:[100,12,3,95],speech:[100,90,70,1],rebound:[10,12,2,1],
  lateNoise:[100,12,3,9],plateau:[12,12,3,1],loud:[500,12,2,1]
})) test('EL-012 decay blocks '+name,()=>assert.throws(()=>admitDecay(decay(levels))));
test('EL-012 decay blocks isolated click',()=>{
  const pcm=decay([100,0,0,0]);
  pcm.writeInt16LE(15,1870);
  assert.throws(()=>admitDecay(pcm));
});
test('reject inconsistent PCM duration',()=>assert.throws(()=>run(track(),track(),Buffer.alloc(1700))));
test('reject spoken symbol beyond PCM even inside MP3',()=>{
  const a=track();
  a.character_end_times_seconds[1]=0.985;
  a.character_start_times_seconds[2]=0.99;
  assert.throws(()=>run(a));
});
test('ordinary validation still rejects early end without confirmed silence',()=>{
  const a=track();
  a.character_end_times_seconds[2]=0.899;
  assert.throws(()=>timing(a,1,()=>false));
});

test('EL-013 rejects ambiguous tails, disordered or inconsistent tracks and wrong review',()=>{
  const a=track();
  a.character_end_times_seconds[2]=.86;
  const pcm=Buffer.alloc(2000);
  pcm.writeInt16LE(4000,1760);
  pcm.writeInt16LE(180,1810);
  const review=(x,y,b=pcm,sha=hash)=>reviewedTail('Да.',[x,y],1,b,1000,hash,sha,900);
  const original=structuredClone(a);
  const [x,y]=review(a,a);
  assert.deepEqual(x,y);
  assert.deepEqual(a,original);
  assert.deepEqual(x.character_end_times_seconds,[.3,.9,.906]);
  assert.throws(()=>review(a,a,pcm,'b'.repeat(64)));
  assert.throws(()=>review(a,a,Buffer.alloc(2000)));
  const other=structuredClone(a);
  other.character_start_times_seconds[1]=.31;
  assert.throws(()=>review(a,other));
  other.character_start_times_seconds[1]=.29;
  assert.throws(()=>review(other,other));
  for(const [sample,value] of [[907,2000],[931,300],[995,10]]){
    const noisy=Buffer.from(pcm);
    noisy.writeInt16LE(value,2*sample);
    assert.throws(()=>review(a,a,noisy));
  }
});

for(const duration of [.96,.992653]) test('EL-013 short exclamation with quiet tail, MP3 '+duration,()=>{
  const a={characters:[...'Мам!'],character_start_times_seconds:[0,.08,.16,.36],
    character_end_times_seconds:[.08,.16,.36,.56]};
  const pcm=Buffer.alloc(960*2);
  pcm.writeInt16LE(1600,600*2);
  for(let i=640;i<767;i++) pcm.writeInt16LE(800-i,2*i);
  pcm.writeInt16LE(8,900*2);
  const run=(d=duration)=>reviewedTail('Мам!',[a,structuredClone(a)],d,pcm,1000,hash,hash,640);
  const [x,y]=run();
  assert.deepEqual(x,y);
  assert.deepEqual(x.character_end_times_seconds,[.08,.16,.64,.767]);
  assert.deepEqual(x.character_start_times_seconds,[0,.08,.16,.64]);
  assert.throws(()=>run(1.061));
  pcm.writeInt16LE(9,900*2);
  assert.throws(()=>run());
});

// Preload in the isolated CLI process. No request is forwarded to the network.
const realMedia=process.env.STUDIO_REAL_MEDIA==='1';
function mockCodecs(fs,child,sync) {
  const rename=fs.renameSync;
  fs.renameSync=(src,dest)=>{
    if(process.env.FAULT==='installed' && src.endsWith('install1')) {
      rename(src,dest);
      throw Error('after install');
    }
    if(process.env.FAULT==='residual' && src.includes('.EL-016-') && !src.endsWith('.mp3')) throw Error('interrupt');
    if(src.endsWith('install'+process.env.FAULT)) throw Error('interrupted install');
    return rename(src,dest);
  };
  // Treat fixture bytes as mono PCM. Test the actual join logic, not the codecs.
  child.execFileSync=(cmd,args,{input})=>{
    if(args.includes('libmp3lame')) return fs.writeFileSync(args.at(-1),input);
    const data=fs.readFileSync(args.at(-1)==='-'?args[args.indexOf('-i')+1]:args.at(-1));
    if(cmd.endsWith('ffprobe.exe')) return JSON.stringify({streams:[{codec_name:'mp3',sample_rate:44100,
      bit_rate:Number(process.env.TEST_KBPS)*1000,channels:1,duration:data.length/88200}]});
    if(args.includes('null')) return;
    if(!args.includes('wav')) throw Error('unexpected codec call');
    return Buffer.concat([Buffer.alloc(12),Buffer.from('data'),Buffer.alloc(4),data]);
  };
  child.spawnSync=()=>({status:0,stderr:'{"input_i":-16,"input_tp":-3,"input_lra":1}'});
  sync();
}

function offline(fs) {
  const count=()=>fs.existsSync('posts')?Number(fs.readFileSync('posts','utf8')):0;
  globalThis.fetch=async (url,{method,body})=>{
    const {pathname,searchParams}=new URL(url);
    if(method==='POST' && searchParams.get('output_format')!=='mp3_44100_'+process.env.TEST_KBPS)
      throw new Error('Unexpected output format');
    const n=count();
    if(process.env.FAULT==='post503' && method==='POST'){
      fs.writeFileSync('posts',String(n+1));
      return new Response(null,{status:503});
    }
    if(pathname.startsWith('/v1/history/') && ['recover503','unavailable'].includes(process.env.FAULT)){
      const tries=fs.existsSync('reads')?Number(fs.readFileSync('reads','utf8')):0;
      fs.writeFileSync('reads',String(tries+1));
      if(!tries) throw new TypeError('network interrupted');
      if(tries===1 || process.env.FAULT==='unavailable') return new Response(null,{status:503});
    }
    if(method==='POST'){
      fs.writeFileSync('posts',String(n+1));
      if(process.env.FAULT==='lost') throw Error('missing response');
      const alignment={characters:[...JSON.parse(body).text],character_start_times_seconds:[0,.3,.7],
        character_end_times_seconds:[.3,.7,1]};
      if(['early','silent'].includes(process.env.FAULT)) alignment.character_end_times_seconds[2]=.8;
      if(process.env.FAULT==='late' || (process.env.FAULT==='middle' && n===1))
        alignment.character_end_times_seconds[2]=1.14;
      return Response.json({audio_base64:fs.readFileSync('sample.mp3','base64'),alignment,
        normalized_alignment:alignment},{headers:{'character-cost':'1','history-item-id':String(n+1)}});
    }
    if(process.env.FAULT==='before') throw Error('offline before POST');
    if(pathname==='/v1/models') return Response.json([{model_id:'test',can_do_text_to_speech:true,
      max_characters_request_subscribed_user:100,languages:[{language_id:'ru'}],
      model_rates:{character_cost_multiplier:1,cost_discount_multiplier:1}}]);
    if(pathname.startsWith('/v1/voices/')) return Response.json({voice_id:pathname.split('/').pop(),category:'premade'});
    if(pathname==='/v1/user/subscription') return Response.json({
      tier:process.env.FAULT==='starter'?'starter':process.env.TEST_KBPS==='192'?'creator':'test',status:'active',
      can_extend_character_limit:false,character_limit:100,character_count:n,next_character_count_reset_unix:4102444800});
    if(pathname==='/v1/usage/character-stats'){
      const time=Array.from({length:33},(_,i)=>Number(searchParams.get('start_unix'))+86400000*i);
      return Response.json({time,usage:{test:time.map((_,i)=>i?0:n)}});
    }
    if(pathname==='/v1/history/'+n){
      if(process.env.FAULT==='history') return new Response(null,{status:400});
      return Response.json({history_item_id:String(n),model_id:'test',
        character_count_change_from:n-1,character_count_change_to:n});
    }
    throw Error('unexpected request');
  };
}

function fixture(t,dialogue=false,kbps=128){
  const cwd=mkdtempSync(join(tmpdir(),'studio-voice-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const file=name=>join(cwd,name);
  const bin='node_modules/@remotion/compositor-win32-x64-msvc';
  mkdirSync(file(bin),{recursive:true});
  if(realMedia){
    for(const name of readdirSync(bin)){
      if(/^(ffmpeg[.]exe|ffprobe[.]exe|.*[.]dll)$/i.test(name))
        copyFileSync(join(bin,name),file(join(bin,name)));
    }
  } else {
    for(const name of ['ffmpeg.exe','ffprobe.exe']) writeFileSync(file(bin+'/'+name),'');
  }
  mkdirSync(file('System'));
  writeFileSync(file('.env'),'ELEVENLABS_API_KEY=offline-fixture-only');
  const narration={provider:'elevenlabs',modelId:'test',language:'ru',outputFormat:'mp3_44100_'+kbps,
    stability:0.5,similarityBoost:0.75,quote:{tier:kbps===192?'creator':'test',modelId:'test',creditsPerCharacter:0.2,
      voiceMultiplier:1,modelMultiplier:1},...(dialogue?{speakers:{A:{voiceId:'a'},B:{voiceId:'b'}}}:{voiceId:'a'})};
  writeFileSync(file('Project.json'),JSON.stringify({narration}));
  writeFileSync(file('Script.md'),dialogue?'[A]\nДа.\n[B]\nВы?':'Да.');
  const pcm=Buffer.alloc(44100*2);
  for(let i=2205;i<41895;i++) pcm.writeInt16LE(Math.round(6000*Math.sin(i/15)),2*i);
  if(realMedia){
    // Exercise the same Windows Python -> bundled tools path as Export QA.
    const probe=execFileSync('python',['-B','-c',`
import subprocess, sys
from pathlib import Path
root = Path(sys.argv[1])
subprocess.run([root/'ffmpeg.exe','-v','error','-f','s16le','-ar','44100','-ac','1','-i','-',
                '-c:a','libmp3lame','-b:a','${kbps}k','-write_xing','1','sample.mp3'],input=sys.stdin.buffer.read(),check=True)
print(subprocess.check_output([root/'ffprobe.exe','-v','error','-show_streams','-of','json','sample.mp3']).decode())
`,resolve(bin)],{cwd,input:pcm,windowsHide:true,stdio:'pipe'});
    const [stream]=JSON.parse(probe).streams;
    assert.equal(stream.codec_name,'mp3');
    assert.equal(Number(stream.sample_rate),44100);
    assert.ok(Math.abs(Number(stream.duration)-1)<0.1);
  } else writeFileSync(file('sample.mp3'),pcm);
  const mock='data:text/javascript,'+encodeURIComponent(
    "import fs from 'node:fs'; import child from 'node:child_process'; import {syncBuiltinESMExports} from 'node:module';"+
    (realMedia?'':'('+mockCodecs+')(fs,child,syncBuiltinESMExports);')+'('+offline+')(fs)');
  function cli(args=[],fault='',error){
    const res=spawnSync(process.execPath,['--import',mock,resolve('System/Scripts/GenerateNarration.ts'),'--project','.',...args],
      {cwd,env:{...process.env,TEST_KBPS:String(kbps),FAULT:fault},encoding:'utf8',windowsHide:true,timeout:30000});
    assert.equal(res.status,error?1:0,res.error?.message??res.stderr);
    if(error) assert.match(res.stderr,error);
    assert.ok(!existsSync(file('Export')),'unexpected subtitle export');
    return res.stdout;
  }
  cli(['--dry-run','--confirm-limit','unlimited','--used','0']);
  return {cli,file,read:name=>JSON.parse(readFileSync(file(name),'utf8'))};
}

test('Creator plan reserves 20% rounded up and rejects Starter before 192 kbps POST',t=>{
  const {cli,file,read}=fixture(t,false,192);
  const project=read('Project.json');
  project.narration.quote.creditsPerCharacter=0.22;
  writeFileSync(file('Project.json'),JSON.stringify(project));
  writeFileSync(file('Script.md'),'А'.repeat(50));
  assert.match(cli(['--dry-run']),/base: 11,\s+reserve: 3,\s+budget: 14/);
  cli([],'starter',/192 кбит/);
  assert.ok(!existsSync(file('posts')));
});

for(const kbps of [128,192]) test('two segments, mastering and reuse preserve internal timing without SRT '+kbps,t=>{
  const {cli,read}=fixture(t,true,kbps);
  cli();
  const result=read('Audio/Alignment.json');
  assert.equal(result.timing.alignment.characters.join(''),'Да.\n\nВы?');
  assert.deepEqual(result.timing.normalized_alignment,result.timing.alignment);
  assert.ok(result.mastering);
  assert.deepEqual(result.joins.map(j=>[j.from,j.to,j.samples]),[[0,3,44100],[5,8,44100]]);
  const [a,b]=result.joins;
  assert.equal(a.start,0);
  if(realMedia){
    // Lossy encoding can move the quiet-edge threshold slightly.
    assert.ok(Math.abs(b.pauseSamples-9702)<441);
    const {lufs,peak}=result.mastering.after;
    assert.ok(Math.abs(lufs+16)<=1 && Number.isFinite(peak) && peak<=-1.5);
    console.log('REAL MP3 / FFprobe 44100 Hz, LUFS',lufs,'dBTP',peak,'seconds',result.decodedDuration);
  } else assert.equal(b.pauseSamples,9702);
  assert.equal(result.timing.words[1].start,b.start);
  assert.equal(a.end,1);
  assert.equal(b.start,1+b.pauseSamples/44100);
  assert.equal(b.end,result.decodedDuration);
  assert.equal(result.bill.spent,2);
  cli();
  assert.deepEqual(read('Audio/Alignment.json'),result);
  assert.equal(read('posts'),2);
});

for(const fault of ['recover503','unavailable','post503']) test('bounded reads and single POST '+fault,t=>{
  const {cli,read,file}=fixture(t);
  cli([],fault,fault==='recover503'?undefined:/HTTP 503/);
  if(fault!=='post503') assert.equal(read('reads'),3);
  if(fault==='unavailable') cli(['--recover']);
  if(fault==='post503'){
    assert.ok(existsSync(file('System/ElevenLabs.json.pending')));
    cli([],'',/Незавершённое списание/);
  } else assert.equal(read('System/ElevenLabs.json').used,1);
  assert.equal(read('posts'),1);
});

test('single voice completes and reuses without SRT',t=>{
  const {cli,read}=fixture(t);
  cli();
  const result=read('Audio/Alignment.json');
  assert.deepEqual(result.timing.sentences,[{text:'Да.',start:0,end:1}]);
  cli();
  assert.deepEqual(read('Audio/Alignment.json'),result);
  assert.equal(read('posts'),1);
});

for(const kbps of [128,192]) test('saved response recovers once without SRT or repeat POST '+kbps,t=>{
  const {cli,file,read}=fixture(t,false,kbps);
  cli([],'history',/HTTP 400/);
  assert.ok(existsSync(file('Audio/.narration-pending/response.json')));
  cli(['--recover']);
  const result=read('Audio/Alignment.json');
  assert.equal(result.timing.alignment.characters.join(''),'Да.');
  assert.equal(result.bill.spent,1);
  cli(['--recover']);
  cli();
  assert.deepEqual(read('Audio/Alignment.json'),result);
  assert.equal(read('System/ElevenLabs.json').used,1);
  assert.equal(read('posts'),1);
});

test('early end with quiet PCM keeps original marks',{skip:realMedia},t=>{
  const {cli,file,read}=fixture(t);
  const pcm=readFileSync(file('sample.mp3'));
  pcm.fill(0,2*35280);
  writeFileSync(file('sample.mp3'),pcm);
  cli([],'silent');
  assert.equal(read('Audio/Alignment.json').timing.alignment.character_end_times_seconds[2],.8);
});

for(const extra of [0,6615]) test('EL-013 offline recovery, archive, reuse and global joins, extra samples '+extra,{skip:realMedia},t=>{
  const {cli,file,read}=fixture(t,true);
  const pcm=readFileSync(file('sample.mp3'));
  pcm.fill(0,2*39690);
  for(let i=39690;i<41895;i++) pcm.writeInt16LE(Math.floor((41895-i)/6),2*i);
  const first=Buffer.concat([pcm,Buffer.alloc(2*extra)]);
  writeFileSync(file('sample.mp3'),first);
  cli([],'early',/100 мс/);
  const path='Audio/.narration-pending/response.json';
  const original=readFileSync(file(path)), sha=read(path).entry.audioHash;
  cli(['--recover'],'',/100 мс/);
  cli(['--recover','--reviewed-tail',sha,'800'],'',/граница/);
  assert.ok(existsSync(file('System/ElevenLabs.json.pending')));
  const args=['--recover','--reviewed-tail',sha,'900'];
  cli(args);
  cli(args);
  assert.equal(read('posts'),1);
  assert.equal(read('System/ElevenLabs.json').used,1);
  assert.deepEqual(readFileSync(file('Audio/Receipts/'+sha+'.json')),original);
  assert.deepEqual(readFileSync(file('Audio/.narration-work/001.mp3')),first);
  writeFileSync(file('sample.mp3'),pcm);
  cli();
  const result=read('Audio/Alignment.json');
  assert.equal(result.timing.words[0].end,.9);
  assert.equal(result.timing.sentences[0].end,(41895-53)/44100);
  assert.equal(result.joins[0].samples,44100+extra);
  const quiet=(data,reverse)=>{
    let n=0;
    while(Math.abs(data.readInt16LE(reverse?data.length-2-2*n:2*n))<104) n++;
    return n;
  };
  assert.equal(quiet(first,true)+result.joins[1].pauseSamples+quiet(pcm,false),Math.round(.32*44100));
  assert.equal(result.timing.words[1].start,result.joins[1].start);
  assert.deepEqual(result.timing.alignment,result.timing.normalized_alignment);
  assert.equal(read('posts'),2);
});

test('EL-014 defers middle, resumes without repeat payment and restores order',{skip:realMedia},t=>{
  const {cli,file,read}=fixture(t,true);
  writeFileSync(file('Script.md'),'[A]\nДа.\n[B]\nВы?\n[A]\nОн.');
  const pcm=readFileSync(file('sample.mp3'));
  pcm.fill(0,2*39000);
  writeFileSync(file('sample.mp3'),pcm);
  cli(['--defer'],'middle',/Сборка заблокирована/);
  assert.equal(read('posts'),3);
  assert.equal(read('System/ElevenLabs.json').used,3);
  const base='Audio/.narration-work/002';
  const d=read(base+'.json');
  assert.equal(d.deferred.text,'Вы?');
  assert.equal(d.bill.spent,2);
  assert.deepEqual(readFileSync(file(base+'.mp3')),pcm);
  assert.ok(!existsSync(file('Audio/Narration.mp3')));
  cli(['--resolve']);
  cli(['--resolve','002','--complete-ending','a'.repeat(64)]);
  assert.equal(read(base+'.json').deferred.attempts.length,2);
  cli([],'',/Сборка заблокирована/);
  cli(['--resolve','002','--complete-ending',d.audioHash]);
  cli();
  const master=read('Audio/Alignment.json');
  assert.equal(master.timing.alignment.characters.join(''),'Да.\n\nВы?\n\nОн.');
  assert.equal(master.bill.spent,3);
  assert.equal(read('posts'),3);
});

test('EL-014 pending recovery and multiple unresolved segments',{skip:realMedia},t=>{
  const {cli,read,file}=fixture(t,true);
  cli([],'early',/100 мс/);
  cli(['--recover','--defer']);
  cli(['--dry-run']);
  assert.equal(read('posts'),1);
  cli(['--defer'],'early',/001, 002/);
  cli(['--resolve']);
  assert.equal(read('posts'),2);
  assert.equal(read('Audio/.narration-work/002.json').bill.spent,2);
  assert.ok(!existsSync(file('Audio/Alignment.json')));
  const path=file('Audio/.narration-work/001.json');
  const bytes=readFileSync(path);
  rmSync(path);
  cli(['--defer'],'',/Потерян/);
  writeFileSync(path,bytes);
  const receipt=file('Audio/Receipts/'+readdirSync(file('Audio/Receipts'))[0]);
  writeFileSync(receipt,'{}');
  cli(['--defer'],'',/Повреждены/);
  assert.equal(read('posts'),2);
});

test('EL-014 interrupted run verifies context, ledger and EL-013 before reuse',{skip:realMedia},t=>{
  const {cli,file,read}=fixture(t,true);
  const pcm=readFileSync(file('sample.mp3'));
  pcm.fill(0,2*39690);
  for(let i=39690;i<41895;i++) pcm.writeInt16LE(Math.floor((41895-i)/6),2*i);
  writeFileSync(file('sample.mp3'),pcm);
  cli([],'early',/100 мс/);
  cli(['--recover','--defer']);
  const script=readFileSync(file('Script.md'));
  writeFileSync(file('Script.md'),'[A]\nДа.\n[B]\nОн?');
  cli(['--defer'],'',/Автоповтора нет/);
  writeFileSync(file('Script.md'),script);
  const state=file('System/ElevenLabs.json'), before=readFileSync(state);
  writeFileSync(state,JSON.stringify({...JSON.parse(before),used:0}));
  cli(['--defer'],'',/Несогласованная очередь/);
  writeFileSync(state,before);
  assert.equal(read('posts'),1);
  cli([],'',/Сборка заблокирована/);
  const sha=read('Audio/.narration-work/001.json').audioHash;
  cli(['--resolve','001','--reviewed-tail',sha,'900']);
  cli();
  assert.equal(read('Audio/Alignment.json').timing.words[0].end,.9);
  assert.equal(read('posts'),2);
});

test('EL-014 damaged pending audio stays locked',t=>{
  const {cli,file,read}=fixture(t,true);
  cli([],'history',/HTTP 400/);
  writeFileSync(file('Audio/.narration-pending/new0'),'invalid');
  cli(['--recover','--defer'],'',/Повреждено аудио/);
  assert.ok(existsSync(file('System/ElevenLabs.json.pending')));
  assert.equal(read('posts'),1);
});

test('EL-014 financial uncertainty cannot be deferred',t=>{
  const {cli,read,file}=fixture(t,true);
  cli(['--defer'],'history',/HTTP 400/);
  assert.ok(existsSync(file('System/ElevenLabs.json.pending')));
  assert.ok(!existsSync(file('Audio/Receipts')));
  cli(['--defer'],'',/Незавершённое списание/);
  assert.equal(read('posts'),1);
});

test('EL-014 refuses over-budget batch before payment',t=>{
  const {cli,file,read}=fixture(t,true);
  const project=read('Project.json');
  project.narration.approvedBudget=1;
  writeFileSync(file('Project.json'),JSON.stringify(project));
  cli(['--defer'],'',/Превышен бюджет/);
  assert.ok(!existsSync(file('posts')));
});

test('missing response keeps lock and prevents repeat POST',t=>{
  const {cli,file,read}=fixture(t);
  cli([],'lost',/Автоповтора нет/);
  cli(['--recover'],'',/Автоповтора нет/);
  cli([],'',/Незавершённое списание/);
  assert.ok(existsSync(file('System/ElevenLabs.json.pending')));
  assert.ok(existsSync(file('Audio/.narration-pending/request.json')));
  assert.equal(read('posts'),1);
});

const replace=['--replace-deferred','002'];
function queued(t,budget=6) {
  const x=fixture(t,true);
  const project=x.read('Project.json');
  project.narration.approvedBudget=budget;
  writeFileSync(x.file('Project.json'),JSON.stringify(project));
  writeFileSync(x.file('Script.md'),'[A]\nДа.\n[B]\nВы?\n[A]\nОн.');
  x.cli(['--defer'],'middle',/Сборка заблокирована/);
  const bytes=name=>readFileSync(x.file(name));
  const work='Audio/.narration-work/';
  const row=x.read(work+'002.json');
  const originals=()=>['001.json','001.mp3','003.json','003.mp3'].map(n=>bytes(work+n))
    .concat(bytes('Audio/Receipts/EL-014-'+row.run+'-002.json'));
  const paid=originals();
  const audio=bytes(work+'002.mp3');
  const sample=Buffer.from(audio);
  sample.fill(0,0,5000);
  writeFileSync(x.file('sample.mp3'),sample);
  const preview=()=>x.cli([...replace,'--dry-run']).trim().split(/\s+/).at(-1);
  return {...x,work,row,preview,bytes,audio,sample,unchanged:()=>assert.deepEqual(originals(),paid)};
}

test('EL-015 preview, bound approval and preflight interruption',{skip:realMedia},t=>{
  const x=queued(t), y=queued(t);
  const token=x.preview();
  assert.match(token,/^[a-f0-9]{64}$/);
  assert.equal(token,x.preview());
  x.cli(replace,'',/одноразовое/);
  const script=x.bytes('Script.md');
  writeFileSync(x.file('Script.md'),'[A]\nДа.\n[B]\nВы?\n[A]\nМы.');
  x.cli([...replace,'--authorize-once',token],'',/Несогласованная очередь|Возобновите/);
  writeFileSync(x.file('Script.md'),script);
  x.cli([...replace,'--authorize-once',y.preview()],'',/не соответствует/);
  x.cli(['--replace-deferred','001','--authorize-once',token],'',/очереди/);
  x.cli([...replace,'--authorize-once',token],'before',/Автоповтора нет/);
  assert.equal(x.preview(),token);
  assert.equal(x.read('posts'),3);
  assert.equal(x.read('System/ElevenLabs.json').used,3);
  x.unchanged();
});

for(const fault of ['','history','0','1','installed']) test('EL-015 single charge, archive and install '+(fault||'normal'),{skip:realMedia},t=>{
  const x=queued(t);
  const args=[...replace,'--authorize-once',x.preview()];
  x.cli(args,fault,fault?/Автоповтора нет/:undefined);
  if(fault){
    x.cli(args,'',/Незавершённое списание/);
    x.cli(['--recover']);
  }
  x.cli(['--recover']);
  x.cli(args,'',/очереди/);
  const active=x.read(x.work+'002.json');
  assert.equal(active.run,x.row.run);
  assert.equal(active.hash,x.row.hash);
  assert.equal(active.historyId,'4');
  assert.equal(active.deferred,undefined);
  const archive='Audio/Receipts/EL-015-'+active.run+'-002';
  assert.deepEqual(x.bytes(archive+'.original.mp3'),x.audio);
  assert.deepEqual(x.read(archive+'.original.json'),x.row);
  assert.deepEqual(x.bytes(archive+'.mp3'),x.sample);
  assert.equal(x.read(archive+'.json').entry.historyId,'4');
  assert.deepEqual(x.bytes(x.work+'002.mp3'),x.sample);
  x.unchanged();
  x.cli();
  assert.equal(x.read('Audio/Alignment.json').bill.spent,4);
  assert.equal(x.read('System/ElevenLabs.json').used,4);
  assert.equal(x.read('posts'),4);
});

test('EL-015 repeat defect stays blocked, both charges retained',{skip:realMedia},t=>{
  const x=queued(t);
  const args=[...replace,'--authorize-once',x.preview()];
  x.cli(args,'late');
  x.cli(args,'',/уже использована/);
  x.cli(['--resolve']);
  x.cli([],'',/Сборка заблокирована/);
  assert.ok(!existsSync(x.file('Audio/Alignment.json')));
  const row=x.read(x.work+'002.json');
  assert.ok(row.deferred && row.replacement.error);
  assert.deepEqual(x.bytes(x.work+'002.mp3'),x.audio);
  assert.deepEqual(x.bytes('Audio/Receipts/EL-015-'+row.run+'-002.mp3'),x.sample);
  assert.equal(x.read('System/ElevenLabs.json').used,4);
  assert.equal(x.read('posts'),4);
  x.unchanged();
});

test('EL-015 uncertain POST blocks replay and assembly',{skip:realMedia},t=>{
  const x=queued(t);
  const args=[...replace,'--authorize-once',x.preview()];
  x.cli(args,'lost',/Автоповтора нет/);
  x.cli(['--recover'],'',/Автоповтора нет/);
  x.cli(args,'',/Незавершённое списание/);
  x.cli([],'',/Незавершённое списание/);
  assert.equal(x.read('posts'),4);
  x.unchanged();
});

test('EL-015 cannot exceed approved budget',{skip:realMedia},t=>{
  const x=queued(t,3);
  x.cli([...replace,'--dry-run'],'',/Превышен бюджет/);
  assert.equal(x.read('posts'),3);
});

function residualArgs(row,receipt=row.deferred.receipt,hash=row.audioHash) {
  return ['--resolve',row.id,'--verified-residual',row.run,hash,receipt,'800','44100','--complete-clean'];
}
test('EL-016 multiple reviewed segments retain marks, PCM and pauses',{skip:realMedia},t=>{
  const x=fixture(t,true);
  x.cli(['--defer'],'early',/Сборка заблокирована/);
  const work='Audio/.narration-work/';
  const rows=['001','002'].map(id=>x.read(work+id+'.json'));
  for(const row of rows) {
    const bytes=readFileSync(x.file(work+row.id+'.mp3'));
    x.cli(residualArgs(row));
    assert.deepEqual(readFileSync(x.file(work+row.id+'.mp3')),bytes);
    const saved=x.read(work+row.id+'.json');
    assert.equal(saved.timing.alignment.character_end_times_seconds.at(-1),.8);
    assert.equal(saved.residual.samples,44100);
    assert.ok(!saved.deferred);
  }
  x.cli();
  x.cli(['--dry-run']);
  const master=x.read('Audio/Alignment.json');
  const [a,b]=master.joins;
  assert.equal(a.end,1);
  assert.equal(b.start,(44100+b.pauseSamples)/44100);
  assert.equal(master.decodedDuration,(88200+b.pauseSamples)/44100);
  assert.equal(master.timing.alignment.character_end_times_seconds.at(-1),b.start+.8);
  assert.equal(x.read('posts'),2);
});

test('EL-016 requires exact positive assessment, original receipt, run, PCM and valid marks',{skip:realMedia},t=>{
  const x=fixture(t,true);
  x.cli(['--defer'],'early',/Сборка заблокирована/);
  const row=x.read('Audio/.narration-work/001.json');
  const args=residualArgs(row);
  for(const [i,value] of [[3,'0'.repeat(64)],[4,'0'.repeat(64)],[5,'0'.repeat(64)],
    [6,'699'],[6,'801'],[7,'44099'],[8,'--incomplete'],[8,'--extra-speech'],[8,'--noise'],[8,'']]){
    const bad=args.slice();bad[i]=value;
    x.cli(bad,'',/Автоповтора нет/);
  }
  writeFileSync(x.file('System/ElevenLabs.json.pending'),'{}');
  x.cli(args,'',/Незавершённое списание/);
  rmSync(x.file('System/ElevenLabs.json.pending'));
  x.cli(args);
  writeFileSync(x.file('Audio/Receipts/EL-014-'+row.run+'-001.json'),'{}');
  x.cli([],'',/Повреждены|Изменились|Потерян/);
  assert.equal(x.read('posts'),2);
});

test('EL-016 reviewed replacement resumes interrupted switch and retains both costs',{skip:realMedia},t=>{
  const x=queued(t);
  x.cli([...replace,'--authorize-once',x.preview()],'early');
  const row=x.read(x.work+'002.json');
  const path='Audio/Receipts/EL-015-'+row.run+'-002';
  const args=residualArgs(row,row.replacement.receipt,x.read(path+'.json').entry.audioHash);
  x.cli(args,'residual',/Автоповтора нет/);
  x.cli([],'',/прерванный допуск/);
  x.cli(args);
  assert.deepEqual(x.bytes(path+'.original.mp3'),x.audio);
  assert.deepEqual(x.bytes(x.work+'002.mp3'),x.sample);
  x.unchanged();
  x.cli();
  assert.equal(x.read('Audio/Alignment.json').bill.spent,4);
  assert.equal(x.read('posts'),4);
});
