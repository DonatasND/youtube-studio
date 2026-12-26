import type {CSSProperties} from 'react';

const full:CSSProperties={position:'absolute',inset:0};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const type=(s:string,n:number)=>s.slice(0,Math.max(0,Math.floor(n)));
type Insert={t:number;mode:string};
function Keyboard(){
  const special=['⇧','⌫','123','пробел','ввод'];
  return <div style={{position:'absolute',bottom:136,width:'100%',background:'#273642',padding:'12px 8px 18px'}}>
    {['ЙЦУКЕНГШЩЗХ','ФЫВАПРОЛДЖЭ','⇧ЯЧСМИТЬБЮ⌫',['123','🌐','пробел','ввод']].map((row,i)=>
      <div key={i} style={{display:'flex',gap:6,margin:'8px auto',width:i===2?'99%':'100%'}}>
        {Array.from(row).map(k=><div key={k} style={{flex:k==='пробел'?5:special.includes(k)?1.5:1,textAlign:'center',fontSize:k.length>1?25:32,lineHeight:'62px',borderRadius:9,boxShadow:'0 3px #101c24',background:k==='ввод'?'#297e95':special.includes(k)&&k!=='пробел'?'#405264':'#627282'}}>{k}</div>)}
      </div>)}
  </div>;
}

function VeraPhone(){
 return <div style={{position:'absolute',top:67,left:1110,width:557,height:1110,borderRadius:92,border:'13px solid #bcaecf',boxShadow:'0 0 0 6px #594d68,0 30px 60px #160c17aa',background:'linear-gradient(150deg,#f8f6ff,#e3def2)',color:'#2d2639',padding:48,textAlign:'center'}}>
   <div style={{height:32,width:151,borderRadius:25,background:'#131019',margin:'-23px auto 110px'}}/>
   <div style={{margin:'auto',width:160,lineHeight:'160px',borderRadius:90,background:'#9b92b4',color:'#fff',fontSize:82}}>?</div>
   <div style={{fontSize:38,fontWeight:600,marginTop:30}}>Неизвестный номер</div>
   <div style={{fontSize:30,marginTop:24,color:'#51485e'}}>Номер не найден</div>
 </div>;
}

export function Phone({time,t,mode,line}:Insert & {time:number;line:string}) {
  if(mode==='vera')return <VeraPhone/>;
  const incoming=mode==='msg';
  const [clock,body]=line.split('|');
  let text='',sent=false,title='Неизвестный номер',footer='',keyboard=false;
  const messages:string[]=[];
  switch(mode) {
    case 'msg': text=clock==='03:07'&&time<16.9?'Теперь главное…':body;break;
    case 'out': sent=true;text=type(line,t*24+2);break;
    case 'wait':text='· '.repeat(1+Math.floor(t*2)%3);break;
    case 'edit':text=time<320.6?'Через две минуты на тротуар упадёт горшок с цветком.':'Почти.';break;
    case 'rack':if(time>371.55)messages.push('Не ходи сегодня ко второму стеллажу на третьем этаже.');if(time>=376.9) text='Там ты сломаешь руку.';break;
    case 'block':text=time<474.6?'Заблокировать номер':time<475.7?'':time<477.8?'Удалить переписку':time<478.5?'':'Я предупредил тебя.';break;
    case 'call':text=t<(time<1000?1:3.75)?'Вызов…':time<1000?'Не удалось дозвониться':'Номер не обслуживается';break;
    case 'ring':text='Входящий вызов';break;
    case 'draft':title='Начальник';sent=true;text=time<548.55?type('Согласен',t*4):time<549.55?type('Согласен',(549.55-time)*9):type('Сегодня не смогу.',(time-549.55)*7);break;
    case 'typo':title='Начальник';sent=true;text=t<3?'Согалсен':t<3.6?'':'Согласен';break;
    case 'crack':title=''; break;
    case 'keys':keyboard=time<815.45||(time>=819.3&&time<821.85)||time>=822.65;text='';break;
    case 'forward':title='Переслать';footer='';break;
    case 'agree':sent=true;text=type('Согласен.',t*6);break;
    case 'reveal':text=time<1048.4?'· · ·':'Тебя самого.';break;
    case 'choice':
      if(time>=1222) messages.push('Человек, который отказался от подмены.');
      if(time>=1227.3) messages.push('Человек, который согласился на подмену.');
      if(time>=1231.3) text='Какую жизнь ты принимаешь как свою?';
      break;
    case 'warnings':text=time<1294.4?'· · ·':time<1302?'Завтра тебя может ждать нечто ужасное.':'Без моей помощи ты пожалеешь об этом решении.';break;
    case 'write':case 'send':sent=true;text=type('Я принимаю жизнь человека, который отказался от подмены.',(time-1362)*9);break;
    case 'last':if(time>=1382.65)messages.push('Пожалуйста, не надо.');if(time>=1385.85)text='Там очень тихо.';break;
    case 'home':title='';break;
    default:return null;
  }
  if(mode==='out'&&time>=551&&time<556){title='Начальник';text=line;}
  if(mode==='last'&&time>=1391.95)text='';
  const home=mode==='home', call=mode==='ring'||mode==='call';
  const side=['msg','out','rack','wait','agree','reveal','send','last','write','warnings','edit'].includes(mode);
  const left=(time<9||time>=60&&time<69||time>=314&&time<326||time>=448&&time<461||time>=969&&time<980||time>=1184&&time<1190)?false:(time<20||mode==='msg'&&time>=171&&time<175);
  const alpha=home?clamp(t*.65):mode==='last'?clamp((1393-time)*1.1):1;
  return <>
    <div style={{...full,background:side?'linear-gradient('+(left?'90':'270')+'deg,#030e19e8,transparent 86%)':'#07161ecc',backdropFilter:side?'':'blur(12px)'}}/>
    <div style={{position:'absolute',top:66,left:side?(left?106:1034):570,width:752,height:1110,borderRadius:85,
      color:'#edf6fa',border:'10px solid #52616b',background:home?'linear-gradient(165deg,#efae71,#516587 57%,#14263f)':'linear-gradient(156deg,#213746,#0b1721 77%)',
      boxShadow:'0 0 0 9px #080d14,0 28px 70px #0009',overflow:'hidden',opacity:alpha,transform:'translateY('+(1-clamp(t*6))*18+'px)'}}>
      <div style={{fontSize:32,padding:'30px 62px 20px',fontWeight:600}}>{incoming?clock:mode==='rack'?'13:30':mode==='draft'||mode==='typo'?'22:16':''}&nbsp;</div>
      <div style={{position:'absolute',top:32,left:294,width:165,height:32,borderRadius:20,background:'#020910'}}/>
      <div style={{position:'absolute',right:71,top:41,width:46,height:19,border:'3px solid #fff9',borderRadius:6,background:'linear-gradient(90deg,#cbdcde 67%,transparent 67%)'}}/>
      {home?<svg viewBox="0 0 760 900"><circle cx="462" cy="264" r="117" fill="#ffe09c"/><path d="M0 563L260 290 552 500 760 355V900H0" fill="#304359"/><path d="M0 674L460 445 760 533V900H0" fill="#132135"/></svg>:<>
      <div style={{fontSize:43,fontWeight:600,textAlign:'center',padding:'14px 0 33px',borderBottom:'1px solid #ffffff30'}}>{title}</div>
      <div style={{position:'absolute',bottom:keyboard?489:mode==='choice'?146:345,left:42,right:42,display:'flex',flexDirection:'column',gap:22}}>
        {[...messages,...text?[text]:[]].map((m,i)=><div key={i} style={{fontSize:mode==='choice'?45:49,fontWeight:500,lineHeight:1.22,padding:'25px 34px',background:sent?'#216966':call?'transparent':'#334e5e',alignSelf:sent?'flex-end':call?'center':'flex-start',borderRadius:sent?'38px 38px 6px 38px':'38px 38px 38px 6px',opacity:mode==='last'&&i===1?clamp((1392-time)/1.45):1}}>{m}</div>)}
      </div>
      {!call&&mode!=='choice'&&<div style={{position:'absolute',left:42,right:42,bottom:keyboard?467:212,borderRadius:45,padding:'16px 30px',fontSize:36,color:'#c8d9e2',border:'2px solid #a6c5de55'}}>{footer||'Сообщение'}</div>}
      {keyboard&&<Keyboard/>}
      </>}
      <svg width="752" height="1100" style={full}><path d="M752 100L680 159 674 216 613 252 579 327 M680 159L611 166 557 135 523 142 M674 216L706 277 687 355 M611 166L560 212" fill="none" stroke="#e1f3ff" strokeWidth={mode==='crack'?4:2} opacity={mode==='crack'?.86:.32}/></svg>
    </div>
  </>;
}

function Marker({red=false,y=540,open=false}:{red?:boolean;y?:number;open?:boolean}){
  const color=red?'#c62226':'#174dba';
  return <g transform={`translate(950 ${y}) rotate(-11)`} stroke="#251c1f" strokeWidth="3.5" strokeLinejoin="round" style={{filter:'drop-shadow(4px 10px 5px #32190bb0)'}}>
    <path d="M-355 -33L-407 -18V18L-355 33" fill="#292529"/>
    <path d="M-405 -12L-435 -5V11H-405Z" fill={color}/>
    <rect x="-365" y="-35" width="57" height="70" rx="8" fill={color}/>
    <rect x="-328" y="-39" width="715" height="78" rx="11" fill="#e1d8be"/>
    <path d="M-317 -38H-194L-246 38H-317Z M-180 -38H-156L-208 38H-232Z M302 -38H375V38H250Z" fill={color} stroke="none"/>
    <path d="M-143 -26H256M-181 27H210" stroke="#584838" strokeWidth="2"/>
    <text x="-135" y="13" fill="#342b28" stroke="none" style={{font:'italic bold 34px Segoe UI',letterSpacing:3}}>МАРКЕР</text>
    {Array.from({length:24},(_,i)=><path key={i} d={`M${77+i*5} -16v33`} strokeWidth={i%3+1}/>)}
    <rect x="375" y="-38" width="34" height="76" rx="8" fill={color}/>
    <rect x="-362" y="-38" width="768" height="76" rx="9" fill="url(#round)" stroke="none"/>
    <g transform={open?'translate(-75 -147) rotate(18 -260 0)':''}>
      <path d="M-441 -46H-216V46H-441Q-460 46 -460 26V-26Q-460 -46 -441 -46Z" fill={color}/>
      <path d="M-442 -46H-215V46H-442Q-458 46 -458 28V-28Q-458 -46 -442 -46" fill="url(#round)" stroke="none"/>
      {Array.from({length:9},(_,i)=><path key={i} d={`M${-428+i*8} -40v80`} stroke="#140e175e" strokeWidth="3"/>)}
      <rect x="-233" y="-47" width="17" height="94" rx="3" fill={color}/>
      <path d="M-424 -45V-57Q-424 -64 -417 -64L-168 -57Q-149 -55 -154 -44Q-158 -39 -172 -46L-404 -50V-44Z" fill={color}/>
      <path d="M-406 -59L-190 -54M-342 -26H-250" stroke="#ffe8be" opacity=".6" strokeWidth="2"/>
      {!red&&<path d="M-277 46l6 -13 7 3 6 -9 10 19" stroke="#102042" fill="#7396cd"/>}
    </g>
  </g>;
}

function Rubles(){
  return <svg width="1920" height="1080" style={full}>
    <defs><linearGradient id="nickel" x2=".28" y2="1"><stop stopColor="#fbe8bd"/><stop offset=".37" stopColor="#867561"/><stop offset=".72" stopColor="#c8bda2"/><stop offset="1" stopColor="#80746b"/></linearGradient></defs>
    {[[602,664,1,.62,-17],[754,693,5,.76,13],[677,763,2,.69,-23]].map(([x,y,value,size,r])=>
      <g key={value} transform={`translate(${x} ${y}) scale(${size} ${size*.59})`} style={{filter:'drop-shadow(5px 13px 6px #160e0aca)'}}>
        <circle cy={10} r={92} fill="#504237" stroke="#241c17" strokeWidth={4}/>
        <circle r={92} fill="url(#nickel)" stroke="#413526" strokeWidth={4}/>
        <g transform={`rotate(${r})`} stroke="#524636" fill="#f3deb1" paintOrder="stroke" strokeWidth="4">
          <circle r={85} fill="none" stroke="#eee0bf" strokeWidth={3}/>
          <text x="-19" y="19" textAnchor="middle" style={{font:'bold 103px Georgia'}}>{value}</text>
          <text y="53" textAnchor="middle" style={{font:'bold 25px Segoe UI'}}>{value===1?'РУБЛЬ':value===2?'РУБЛЯ':'РУБЛЕЙ'}</text>
          <path d="M-17 68Q78 69 60 -34Q54 -58 36 -46T48 -25Q27 -28 30 -9Q55 -13 57 4Q27 -7 33 16Q57 15 55 27" fill="none"/>
        </g>
      </g>)}
  </svg>;
}

export function Props({mode,t}:Insert){
  if(mode==='coins')return <Rubles/>;
  if(mode==='receipt')return <div style={{position:'absolute',left:530,top:222,background:'#f3e6c9',padding:'84px 90px',font:'bold 48px/1.8 Consolas,monospace',color:'#362e27',transform:'rotate(-8deg)',boxShadow:'8px 15px 35px #31180980'}}>КАССОВЫЙ ЧЕК<br/>------------------------<br/>Маркер красный × 1<br/>------------------------</div>;
  if(!['red','shop','swap','cap','line','spot','blue','drawer','drawerClose','paper','paperWide'].includes(mode))return null;
  const drawer=mode.startsWith('drawer'),line=mode==='line',shop=mode==='shop',paper=mode.startsWith('paper');
  const transform=mode==='cap'?'translate(1540 540) scale(2.15) translate(-950 -540)':mode==='spot'?'translate(960 540) scale(2.4) translate(-671 -660)':mode==='paper'?'translate(960 540) scale(1.65) translate(-1110 -742)':drawer?'translate(960 540) scale('+(mode==='drawer'?.67:.91)+') translate(-960 -540)':'';
  return <svg width={1920} height={1080} style={full}>
    <defs><linearGradient id="round" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#000" stopOpacity=".24"/><stop offset=".18" stopColor="white" stopOpacity=".37"/>
      <stop offset=".27" stopColor="#ffedc2" stopOpacity=".07"/><stop offset=".55" stopColor="#370e01" stopOpacity=".04"/><stop offset=".9" stopColor="#160b10" stopOpacity=".52"/><stop offset="1" stopColor="#f6ad75" stopOpacity=".12"/>
    </linearGradient></defs>
    <g transform={transform}>
      {!drawer&&!shop&&<>
        <path d="M650 656q20 -17 25 0t-24 7z M680 671h5v6h-5z" fill="#ac211a"/>
        <g transform="rotate(5 1140 790)">
          <path d="M800 643H1580V1010H800Z" fill="#f5e6c9" style={{filter:'drop-shadow(4px 8px 5px #35190588)'}}/>
          <path d="M883 751q79 -16 194 -8t132 -6l-4 14q-67 10 -163 5t-162 9z" fill="#b82124"/>
          {(line||paper||mode==='spot'||mode==='blue')&&<path d="M883 869 Q985 848 1140 862T1470 846" fill="none" strokeLinecap="round" stroke="#134eba" strokeWidth="17" pathLength="1" strokeDasharray="1" strokeDashoffset={line?1-clamp((t-1.1)*.8):0}/>}
        </g>
      </>}
      {shop&&<Marker y={748}/>}
      {(mode!=='swap'||t>=2.92)&&<Marker red={mode==='red'||shop} y={shop?350:540} open={line}/>}
    </g>
  </svg>;
}
