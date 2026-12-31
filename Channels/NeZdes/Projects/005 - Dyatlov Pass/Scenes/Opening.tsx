import {AbsoluteFill,Img,random,useCurrentFrame} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';
import {Reveal,TitleCard} from '../../../../../Engine/Components/Graphics';
import {SubscribeDemo} from './SubscribeDemo';
import {Audio} from './Audio';
import {Diagram} from './Diagrams';
import {art,frames as F,shots} from './Timeline';
import project from '../Project.json';

const total=project.durationInFrames;
const cold=new Set('Camp Trail Ridge Dusk Walk Outside Lost Buried Search Sky Slide Survey Dig Tracks Inspect Forest Cedar Skis Station Truck'.split(' '));
const flakes=Array.from({length:58},(_,i)=>{
 const length=3+random(i)*20;
 return <path key={i} d={`M${random(i+70)*640} ${random(i+140)*540}l${length} ${length*.34}`} stroke="#e8f4ff" strokeWidth={1+random(i)} opacity={.17+random(i+200)*.5}/>;
});
function Snow({f,strength=1}:{f:number;strength?:number}){
 return <svg viewBox="0 0 1920 1080" style={{position:'absolute',inset:0,opacity:strength}}>
  <defs>{[0,1].map(i=><pattern key={i} id={'snow'+i} patternUnits="userSpaceOnUse" width="640" height="540"
    x={(f*(i?23:9)+20*Math.sin(f/12))%640} y={(f*(i?8:3))%540}>{flakes}</pattern>)}</defs>
  <rect width="1920" height="1080" fill="url(#snow0)"/><rect width="1920" height="1080" fill="url(#snow1)" opacity=".55"/>
 </svg>;
}
function Whiteout({f}:{f:number}){
 const walk=track(f,[F[177],F[179]],[0,1]), fog=track(f,[F[180],F[181],F[185],F[188],F[192],F[202]],[0,.998,.998,.99,.96,.985]);
 const sway=Math.sin(f*.29)*walk;
 return <AbsoluteFill style={{background:'#132a41'}}>
   <Img src={art.Camp} style={{width:'100%',transformOrigin:'22% 64%',transform:`scale(${1.52-walk*.48}) translate(${sway*6}px,${Math.abs(sway)*12}px)`}}/>
   <AbsoluteFill style={{background:'#233347',opacity:fog*.78}}/>
   <AbsoluteFill style={{background:'linear-gradient(162deg,#7f97a9,#e4edf1 65%,#8dabbc)',opacity:fog}}/>
   <AbsoluteFill style={{background:`radial-gradient(ellipse 66% 64% at ${50+Math.sin(f/39)*49}% 50%,#fff9,transparent 100%)`,opacity:fog}}/>
 </AbsoluteFill>;
}
function ImagePlan({f,index}:{f:number;index:number}){
 const [at,name,start,end,x,y]=shots[index], next=shots[index+1]?.[0]??total;
 const t=f-at, zoom=track(f,[at-10,next+10],[start,end]);
 if(name==='pov')return <Whiteout f={f}/>;
 if(!art[name])return <Diagram name={name} f={f} t={t}/>;
 const breathe=name==='Look'||name==='Lost';
 const swing=name==='Walk'||name==='Skis'||name==='Powder'?Math.sin(t*.15)*9:0;
 const glide=track(f,[at-16,next+16],[0,1]);
 const lateral=['Briefing','Departure','Train','Leaving','Grooves','Skis','Powder','Climb','Descent','Treeline','Street','Pavement','Walk','Gully','Drift'].includes(name);
 const lift=name==='Canopy'||name==='Basin'||name==='Saddle';
 const vanish=at===F[190]?track(t,[0,80],[.5,.98]):0;
 return <AbsoluteFill>
   <Img src={art[name]} style={{width:'100%',height:'100%',transformOrigin:(lateral||lift)?'center':x+'% '+y+'%',
     transform:`translate(${lateral?(0.5-glide)*124:0}px,${lift?(glide-.5)*74:0}px) scale(${lateral||lift?zoom*1.082:zoom}) translate(${swing}px,${Math.abs(swing)}px)`}}/>
   {(name==='Street'||name==='Pavement')&&<AbsoluteFill style={{background:'#081525',opacity:track(f,[F[98],F[99]],[0,.87])}}/>}
   {name==='Train'&&<AbsoluteFill style={{background:'linear-gradient(90deg,transparent 40%,#031122aa 48% 53%,transparent 60%)',transform:'translateX('+((t*4)%140-70)+'%)'}}/>}
   {(name==='Kettle'||name==='Pencil')&&<AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 100%,#ff943caa,transparent 65%)',opacity:.46+.13*Math.sin(f*.68)+.17*Math.sin(f*.26)}}/>}
   {['Camera','Negative','Inventory','Lab','Knit'].includes(name)&&<AbsoluteFill style={{
    background:`linear-gradient(112deg,transparent ${glide*132-30}%,#c3eaff38 ${glide*132-16}%,transparent ${glide*132-4}%)`,opacity:Math.sin(Math.PI*glide)**2}}/>}
   {breathe&&<div style={{position:'absolute',left:(name==='Look'?807:1040)+t%86*3,top:(name==='Look'?450:535)-t%86*1.35,
    width:510,height:165,borderRadius:'50%',background:'radial-gradient(ellipse,#ccdeed88,transparent 68%)',
    opacity:track(t%86,[0,15,62],[0,.52,0]),transform:'scale('+track(t%86,[0,60],[.18,1.4])+')',transformOrigin:'left'}}/>}
   {['Interior','Camera','Vacant','Laces','Inner','Still'].includes(name)&&<AbsoluteFill style={{background:`linear-gradient(110deg,transparent ${glide*166-66}%,#010611aa ${glide*166-33}%,transparent ${glide*166}%)`}}/>}
   {vanish>0&&<AbsoluteFill style={{background:'#c5d5df',opacity:vanish}}/>}
   <AbsoluteFill style={{background:'radial-gradient(ellipse,transparent 48%,#01091780)'}}/>
 </AbsoluteFill>;
}

// Optical transitions follow the object or medium crossing the lens.
function Edit({f}:{f:number}){
 const i=shots.filter(([at])=>at<=f).length-1;
 const j=shots[i+1]&&shots[i+1][0]-f<15?i+1:i;
 const [at,,, ,,,kind]=shots[j];
 const length=kind==='cut'?0:kind==='blink'?5:kind==='lens'?8:kind==='pan'?10:14;
 const base=<ImagePlan f={f} index={i}/>;
 const p=track(f,[at-length-1,at+length+1],[0,1]), peak=Math.sin(Math.PI*p);
 const snowAt=(n:string)=>n==='pov'?1:n==='Forest'?.22:cold.has(n)?.65:0;
 const amount=j>0&&length?snowAt(shots[j-1][1])*(1-p)+snowAt(shots[j][1])*p:snowAt(shots[i][1]);
 let content=base;
 if(j>0&&length&&Math.abs(f-at)<=length){
   const before=<ImagePlan f={f} index={j-1}/>,after=<ImagePlan f={f} index={j}/>;
   if(kind==='travel'){
    const offset=track(p,[0,1],[0,1]);
    content=<>{before}<AbsoluteFill style={{clipPath:'inset(0 0 0 '+(100-offset*100)+'%)'}}>{after}</AbsoluteFill>
     <AbsoluteFill style={{width:'26%',left:(87-offset*100)+'%',background:'linear-gradient(90deg,transparent,#08101c 30%,#171c24 69%,transparent)',filter:'blur(18px)'}}/></>;
   }else if(kind==='slit'||kind==='lens'){
    const mask=kind==='slit'?`polygon(0% ${88-p*110}%,100% ${14-p*110}%,100% ${14+p*110}%,0% ${88+p*110}%)`:`circle(${p*115}% at 47% 49%)`;
    content=<>{before}<AbsoluteFill style={{clipPath:mask}}>{after}</AbsoluteFill>
      {kind==='lens'&&<AbsoluteFill style={{background:'#ffefdc',opacity:.32*Math.pow(peak,5)}}/>}</>;
   }else if(['page','paper','tree','fabric'].includes(kind)){
    const paper=kind==='page'||kind==='paper', tree=kind==='tree';
    const edge=track(p,[0,1],[-32,132]);
    content=<>{before}<AbsoluteFill style={{clipPath:`polygon(0 0,${edge+6}% 0,${edge-6}% 100%,0 100%)`}}>{after}</AbsoluteFill>
    <AbsoluteFill style={{left:(edge-(paper?8:19))+'%',width:paper?'16%':'38%',top:'-20%',height:'140%',transform:'skewX(-12deg)',
      background:paper?'linear-gradient(90deg,transparent,#34281744 32%,#efe9d9 48%,#b5ad9e 50%,#030f1c99 51%,transparent)':tree?'linear-gradient(90deg,transparent,#101d24 24%,#020912 60%,#273947 75%,transparent)':'linear-gradient(90deg,transparent,#090e17 28%,#202831 43%,#06090f 52%,#121a24 70%,transparent)',filter:paper?'none':'blur(13px)'}}/></>;
   }else if(kind==='pan'){
    content=<AbsoluteFill style={{transform:`scale(1.17) translateX(${(p<.5?-p:1-p)*14}%)`,filter:`blur(${peak**5*17}px)`}}>{base}</AbsoluteFill>;
   }else if(kind==='blink'){
    content=<AbsoluteFill style={{clipPath:`inset(${peak*50}% 0)`}}>{base}</AbsoluteFill>;
   }else{
    const mist=kind==='gust'||kind==='snow'||kind==='steam';
    content=<>{before}<AbsoluteFill style={{opacity:p}}>{after}</AbsoluteFill>
     {mist&&<AbsoluteFill style={{background:`radial-gradient(ellipse 86% 96% at ${-25+p*150}% ${65-p*30}%,${kind==='steam'?'#ffedd3da':'#e0ecf1ed'},transparent 100%)`,opacity:peak*peak*(kind==='gust'?.91:.58)}}/>}</>;
   }
 }
 return <>{content}{amount>0&&<Snow f={f} strength={amount}/>}</>;
}
const labels:[number,number,string,string][]=[
 [F[18],150,'23 января 1959','Свердловск'],[F[23],137,'Руководитель группы','Игорь Дятлов  /  23 года'],
 [F[29],172,'Последний посёлок','Второй Северный'],[F[30],194,'Возвращается домой','Юрий Юдин'],
 [F[42],120,'31 января','Граница леса'],[F[51],170,'1 февраля','Запас на обратный путь'],
 [F[53],174,'Северный Урал','Холатчахль'],[F[66]+94,168,'12 февраля','Ждут телеграмму'],
 [F[72],138,'26 февраля','Палатка найдена'],[F[106],168,'Начало мая','Овраг у ручья'],
 [F[118]+109,189,'Постановление 1959 года','«Стихийная сила»'],[F[123],174,'Версии','Подтверждения нет'],
 [F[137],238,'Образ в воображении героя','Большая лавина'],[F[142],272,'Проверка прокуратуры  /  2020','Вывод проверки — лавина'],
 [F[143],231,'Gaume & Puzrin  /  2021','Модель снежной доски'],[F[165],296,'Полевые наблюдения','Следы схода снежных досок'],
 [F[168],165,'Февраль 1959','Сход не доказан'],[F[191],170,'Оценка прокуратуры','Видимость — несколько метров'],
 [F[215],119,'1 февраля 1959','Подготовка стоянки']
];
const chapters:[number,string][]=[[17,'Их было десять'],[37,'Последняя стоянка'],[66,'Двадцать пять дней спустя'],[93,'Полтора километра'],[118,'Загадка на десятилетия'],[136,'Лавина, которую никто не увидел'],[173,'Дорога обратно'],[209,'Последний снимок']];
export function Opening(){
 const f=useCurrentFrame();
 return <AbsoluteFill style={{background:'#030912',overflow:'hidden'}}>
  <Audio/>
  <AbsoluteFill style={{opacity:track(f,[2,18,total-25,total-1],[0,1,1,0])}}>
   <Edit f={f}/>
   <Reveal from={0} duration={185} style={{top:62,left:84,font:'600 27px Segoe UI',letterSpacing:5,borderLeft:'4px solid #cb8564',paddingLeft:19,textShadow:'0 2px 7px black'}}>РЕКОНСТРУКЦИЯ</Reveal>
   <TitleCard from={1871} duration={119} edge={17} title="ПЕРЕВАЛ ДЯТЛОВА" kicker="Северный Урал  •  Февраль 1959 года"/>
   {chapters.map(([k,name],i)=><Reveal key={k} from={F[k]-8} duration={k===17?88:103} style={{left:85,top:69,fontSize:51,fontWeight:600,background:'#071522d9',padding:'13px 30px',borderLeft:'6px solid #c97850'}}>
    <span style={{color:'#edb781',fontSize:35,marginRight:22}}>0{i+2}</span>{name}
   </Reveal>)}
   {labels.map(([from,duration,k,v])=><Reveal key={from} from={from} duration={duration} style={{bottom:91,left:96,background:'#081725e6',padding:'21px 38px',borderLeft:'5px solid #da8a61'}}>
    <div style={{fontSize:29,letterSpacing:3,color:'#ffca94'}}>{k}</div><div style={{font:'56px Georgia',marginTop:8}}>{v}</div>
   </Reveal>)}
   {['Expedition','Dig','Hug'].includes(shots.filter(([at])=>at<=f).at(-1)![1])&&<div style={{position:'absolute',right:60,bottom:48,color:'#fff',font:'25px Segoe UI',letterSpacing:4,textShadow:'0 2px 7px black'}}>РЕКОНСТРУКЦИЯ</div>}
   <Reveal from={F[49]} duration={F[50]-F[49]} style={{left:128,right:128,bottom:114,font:'italic 51px/1.35 Georgia',padding:41,background:'#071421cb'}}>«Трудно представить подобный уют где-то на хребте, при пронзительном вое ветра, сотне километров от населённых пунктов».</Reveal>
   <SubscribeDemo t={f-12888}/>
  </AbsoluteFill>
 </AbsoluteFill>;
}