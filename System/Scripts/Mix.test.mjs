import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gainAt,speechWindows} from '../../Engine/Components/Mix.ts';

const music={from:0,duration:300,bus:'music',gain:.8,duck:{floor:.25,attack:10,release:20,hold:5}};
const voice={from:30,duration:60,bus:'speech',gain:1,trim:60,speech:[{start:1,end:3},{start:3,end:5}]};
const w=speechWindows([voice,{...voice,from:150,trim:120},music],30);
test('trim, split and inserted pause',()=>{
  assert.deepEqual(w,[{from:30,duration:30},{from:60,duration:30},{from:150,duration:30}]);
  assert.equal(gainAt(music,130,w),.8);
});
test('attack, overlapping words, hold and release',()=>{
  assert.deepEqual([20,25,30,59,60,94,105,115].map(f=>gainAt(music,f,w)),[.8,.5,.2,.2,.2,.2,.5,.8]);
  assert.equal(gainAt(music,50,w,{speech:0}),.8);
  assert.equal(gainAt({...music,duck:false},50,w),.8);
});
test('J/L overlap, fades and independent automation',()=>{
  const a={bus:'ambience',from:0,duration:111,gain:1,fadeOut:20};
  const b={...a,from:90,fadeIn:20};
  for(let i=90;i<=110;i++) assert.ok(Math.abs(gainAt(a,i,w)+gainAt(b,i,w)-1)<1e-9);
  assert.equal(gainAt(a,111,w),0);
  assert.equal(gainAt({...a,bus:'sfx',automate:f=>f===42?.5:0},42,w,{sfx:.4}),.2);
  assert.equal(gainAt(a,42,w,{ambience:0}),0);
});
