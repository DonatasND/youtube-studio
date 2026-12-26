import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewedEnding, subtitles, timing, muteReviewedTail} from './GenerateNarration.ts';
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
  assert.equal(subtitles(a.characters.join(''),x,0.98),'1\n00:00:00,000 --> 00:00:00,980\nДа'+mark+'\n');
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
