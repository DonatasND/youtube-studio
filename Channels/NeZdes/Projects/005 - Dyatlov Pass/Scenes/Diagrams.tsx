import {AbsoluteFill,random} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';
import {frames as F} from './Timeline';

const ink='#1a3544', red='#a93e2e', gold='#f2be88';
const show=(f:number,start:number)=>track(f,[start,start+22],[0,1]);
const names=['Юрий Дорошенко','Георгий Кривонищенко','Игорь Дятлов','Зина Колмогорова','Рустем Слободин','Людмила Дубинина','Семён Золотарёв','Александр Колеватов','Николай Тибо-Бриньоль'];
const topo=Array.from({length:38},(_,i)=><path key={i} d={`M-100 ${i*38-300}q500 300 810 25t760 115t640 0`} fill="none" stroke="#4d756e" opacity=".13" strokeWidth="2"/>);

function Route({f,t}:{f:number;t:number}){
 const journey=f<F[29]+15, paths=['Свердловск','Ивдель','Вижай','Второй Северный','Северный Урал'];
 const p=track(t,[8,journey?98:148],[0,1]);
 return <>
  {topo}
  <text x="132" y="170" fontSize="66" fontWeight="700">{journey?'К началу маршрута':'Где искать группу?'}</text>
  <path d="M170 830L590 675L880 700L1240 485L1620 325" stroke={red} strokeWidth="9" fill="none" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p}/>
  {[[170,830],[590,675],[880,700],[1240,485],[1620,325]].map(([x,y],i)=><g key={i} opacity={show(p*150,i*31)}>
   <circle cx={x} cy={y} r="17" fill={red}/><text x={x-(i===4?115:45)} y={y+(i%2?72:-47)} fontSize="42">{paths[i]}</text>
  </g>)}
  {!journey&&[0,1,2].map(i=><circle key={i} cx="1620" cy="325" r={20+(t+40*i)%120*2} opacity={.6*(1-(t+40*i)%120/120)} fill="none" stroke={red} strokeWidth="4"/>)}
  <text x="135" y="976" fontSize="30">{f>=F[27]&&journey?'ПОЕЗД     /     АВТОБУС     /     ПОПУТНАЯ МАШИНА':'СХЕМА МАРШРУТА    •    БЕЗ МАСШТАБА'}</text>
 </>;
}

function Findings({t,ravine}:{t:number;ravine:boolean}){
 const returning=t>=325;
 const points=ravine?[[5,925,375],[6,925,515],[7,925,655],[8,925,795]]:
  [[3,570,355],[4,860,515],[2,1150,675]];
 return <>
  {topo}
  <text x="110" y="126" fontSize="68" fontWeight="700">{ravine?'Овраг у ручья':'Кедр и склон'}</text>
  <text x="112" y="194" fontSize="38">Места обнаружения · условная схема без масштаба</text>
  {ravine?<><path d="M750 250Q925 335 925 480Q930 567 875 650L780 820L675 935" fill="none" stroke="#548ba0" strokeWidth="20" opacity=".8"/>
   <path d="M146 540l70 -150 70 150Z" fill={ink}/><text x="155" y="610" fontSize="52">Кедр</text>
   <path d="M925 480H987M1005 307H987V765H1005" fill="none" stroke={ink} strokeWidth="5"/><circle cx="925" cy="480" r="19" fill={red}/>
   <text x="436" y="795" fontSize="51" fill="#32637a">Ручей</text></>:
   <><path d="M130 340l68 -93 68 93Z" fill={red}/><text x="103" y="411" fontSize="52">Палатка</text>
   <path d="M275 301L570 355 860 515 1150 675 1510 872" fill="none" stroke={red} strokeWidth="7" strokeDasharray="17 12"/>
   {[[703,428],[1000,592],[1320,768]].map(([x,y])=><path key={x} transform={`translate(${x} ${y}) rotate(${returning?209:29})`} opacity={track(t,[305,323,327,345],[1,0,0,1])} d="M-25 -22L26 0 -25 22Z" fill={red}/>)}
   <text x="105" y="553" fontSize="39" fill={red}>{returning?'Возможный возврат':'Направление спуска'}</text>
   <path d="M1515 880l62 -125 62 125Z" fill={ink}/><text x="1650" y="877" fontSize="51">Кедр</text>
   <circle cx="1490" cy="860" r="18" fill={red}/><path d="M1490 860H990V914" stroke={ink} strokeWidth="4" fill="none"/>
   {names.slice(0,2).map((n,i)=><text key={n} x="940" y={863+i*71} textAnchor="end" fontSize="54" fontWeight="600" opacity={show(t,5+i*30)}>{n}</text>)}</>}
  {points.map(([i,x,y],k)=><g key={i} opacity={show(t,ravine?6+k*19:78+k*20)}>
   {!ravine&&<path d={`M${x} ${y}l48 -52h46`} fill="none" stroke={ink} strokeWidth="4"/>}
   {!ravine&&<circle cx={x} cy={y} r="18" fill={red} stroke="#fff" strokeWidth="4"/>}
   <text x={x+108} y={y-36} fontSize="53" fontWeight="600">{names[i]}</text>
  </g>)}
  <text x="110" y="1020" fontSize="35">{ravine?'Точное взаимное положение четверых не показано':returning?'Возвращение к палатке — предположение по расположению троих':'Стрелки показывают направление к лесу, а не путь каждого человека'}</text>
 </>;
}

function MapView({f,t,compass}:{f:number;t:number;compass:boolean}){
 const back=f>=F[203];
 if(f>=13587&&f<14558)return <Findings t={t} ravine={f>=14302}/>;
 const p=track(t,[0,back?205:80],[0,1]);
 const title=compass?'Направление потеряно':back?'На карте всё просто':'От палатки до леса';
 return <>
 {topo}
 <text x="130" y="155" fontWeight="700" fontSize="65">{title}</text>
 <text x="135" y="214" fontSize="29" letterSpacing="5">УСЛОВНАЯ СХЕМА</text>
 <g>
 {Array.from({length:80},(_,i)=><path key={i} transform={`translate(${1280+random(i)*700} ${710+random(i+111)*430})`} d="M0 -50l-24 60h48Z" fill="#345b5b" opacity=".38"/>)}
 <path d="M210 359l55 -78 56 78Z" fill={red}/><text x="195" y="418" fontSize="44">Палатка</text>
 <path d="M1500 742l-50 100h100Z" fill={ink}/><text x="1410" y="701" fontSize="44">Кедр</text>
 <path d="M271 354L1500 800" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p} stroke={red} strokeWidth="7"/>
 {!compass&&<text x="740" y="484" transform="rotate(20 740 484)" fontWeight="700" fontSize="61" opacity={p}>≈ 1,5 км</text>}
 </g>
 {compass&&<g transform={`translate(815 552) rotate(${track(t,[0,55,120,186],[0,92,-64,102])})`}>
 <circle r="220" fill="#f7f3e9" stroke={ink} strokeWidth="4"/><path d="M0 -184L-38 0H38Z" fill={red}/><path d="M0 184L-38 0H38Z"/></g>}
 </>;
}

function Profile({f,t}:{f:number;t:number}){
 const recap=f>=F[165], u=recap?F[161]+45:f;
 const section=show(u,F[145]), cut=show(u,F[152]), load=track(u,[F[156],F[160]],[0,1]);
 const slip=track(u,[F[161],F[161]+46],[0,1],'in'), cover=show(u,F[164]);
 const shift=slip*152;
 const focus=track(u,[F[145],F[147],F[149],F[151],F[154],F[156],F[161],F[162],F[164]],[0,.32,.18,.08,.28,.05,.06,.36,0]);
 const cake=track(u,[F[149]-9,F[149]+15,F[150]-10,F[150]+12],[0,1,1,0]);
 const steps=[F[145],F[148],F[152],F[155],F[160],F[161],F[164]];
 const caption=u<F[148]?'Рельеф под снегом':u<F[152]?'Плотная доска над рыхлым слоем':u<F[155]?'Подрезка склона':u<F[160]?'Ветер наращивает нагрузку':u<F[161]?'Слабый слой разрушается':u<F[164]?'Смещение снежной доски':'Метель заметает следы';
 return <>
 <rect width="1920" height="1080" fill="#c9dce4"/>
 <text x="112" y="95" fill={red} fontSize="32" letterSpacing="5">ГИПОТЕЗА    /    СХЕМА БЕЗ МАСШТАБА</text>
 <text x="110" y="190" fontWeight="700" fontSize="61">{caption}</text>
 <g transform={`translate(1130 625) scale(${1+focus}) translate(-1130 -625)`}>
 <g transform="translate(0 292) skewY(17)">
 <path d="M0 174L290 149L455 181L752 122L900 151L1130 139L1360 178L1600 164L1920 130V850H0Z" fill="#415a66"/>
 <path d="M0 0H1920V130L1600 164L1360 178L1130 139L900 151L752 122L455 181L290 149L0 174Z" fill="#91aebc"/>
 <rect width="1920" height="113" fill="#f7fbfd"/>
 <rect y="91" width="1920" height="27" fill={u<F[160]?'#d1986b':red} opacity={show(u,F[148])}/>
 <path d="M410 0H1100V91H410Z" fill="#77909c"/>
 <g transform={`translate(${shift} 0)`}>
 <path d="M410 0H1100V91H410Z" fill="#f8fcff"/>
 <path d={`M410 0 Q770 ${-225*load} 1100 0Z`} fill="#f8fcff"/>
 {slip>0&&<path d="M410 0V91" stroke={red} strokeWidth="7"/>}
 </g>
 {u>=F[156]&&u<F[161]&&Array.from({length:64},(_,i)=>{
 const p=((t*4+i*17)%470)/470;
 return <circle key={i} cx={250+780*p} cy={-55-95*random(i)+52*p} r={2+random(i)*4} fill="white"/>})}
 {u>=F[159]&&u<F[161]&&[680,830,980].map(x=><path key={x} d={`M${x} -127v90m-14 -18l14 18 14 -18`} stroke={red} strokeWidth="7" fill="none"/>)}
 </g>
 <path d="M1100 628V720H1400Z" fill="#c9dce4" opacity={cut}/>
 <g transform={`translate(1245 720) scale(1 ${1-slip*.39})`} opacity={cut}>
 <path d="M-131 0L-30 -143L128 0Z" fill="#ba603b"/><path d="M-131 0L-30 -143L16 0Z" fill="#653c32"/>
 </g>
 {slip>0&&<path d="M1100 627l153 47v85l-153 -44Z" fill="#e3eef4" opacity={slip}/>}
 <path d="M0 292L1920 879V1080H0Z" fill="#f1f6fa" opacity={1-section}/>
 <path d="M200 353Q600 436 1100 627T1800 843L1800 906L200 453Z" fill="#edf5f9" opacity={cover}/>
 </g>
 {u<F[152]&&<g opacity={show(u,F[146])}>
   <path d="M470 641L300 765H132" stroke={ink} strokeWidth="4" fill="none"/>
   <text x="135" y="825" fontSize="39" fill="white">Неровное основание</text>
 </g>}
 {cake>0&&<g opacity={cake} transform={`translate(${1180+800*(1-cake)} 250)`}>
   <rect width="635" height="421" rx="14" fill="#faf6ea"/>
   <text x="50" y="75" fontSize="39">Как слоёный пирог</text>
   {[0,1,2].map((k)=><g key={k} transform={`translate(53 ${148+75*k+track(u,[F[149]+40,F[149]+172],[0,(k-1)*32])})`}>
    <path d="M0 0h355l164 -38H164Z" fill={k===1?'#e4be84':'#c37e4b'}/>
    <rect width="355" height="47" fill={k===1?'#deb77d':'#92512d'}/>
    <path d="M355 0l164 -38v47l-164 38Z" fill={k===1?'#b78d58':'#703b24'}/>
    {k===1&&<text x="30" y="34" fontSize="31">Рыхлый слой</text>}
   </g>)}
 </g>}
 {u>=F[152]&&u<F[155]&&<g opacity={show(u,F[152])}><path d="M1100 632l105 -235h325" stroke={red} strokeWidth="4" fill="none"/><text x="1220" y="370" fontSize="38">Срез под площадку</text></g>}
 {u>=F[162]&&u<F[164]&&<g opacity={show(u,F[162])}><path d="M1245 643l175 -260h305" stroke={red} strokeWidth="4" fill="none"/><text x="1400" y="348" fontSize="37">Зона удара</text></g>}
 {steps.map((v,i)=><rect key={v} x={112+i*240} y={226} width={225} height={7} fill={u>=v?red:'#91aebc'}/>)}
 <rect x="0" y="945" width="1920" height="135" fill="#183545"/>
 <text x="106" y="1022" fill="white" fontSize="39">{u<F[152]?'Сверху — плотный снег. Под ним — слабый слой.':u<F[160]?'Возможна задержка между подрезкой и сходом.':'Сход именно в ту ночь не доказан.'}</text>
 </>;
}
export function Diagram({name,f,t}:{name:string;f:number;t:number}){
 const news=name==='news', lab=name==='labcard', cuts=name==='cuts', causes=name==='causes';
 return <svg viewBox="0 0 1920 1080" style={{width:'100%',height:'100%',background:'#edece3',fontFamily:'Segoe UI',fill:ink}}>
 {name==='profile'?<Profile f={f} t={t}/>:name==='route'?<Route f={f} t={t}/>:name==='map'||name==='compass'?<MapView f={f} t={t} compass={name==='compass'}/>:<>
 <path d="M145 123H1775M145 934H1775" stroke={ink} strokeWidth="3"/>
 <text x="145" y="212" fill={red} fontSize="31" letterSpacing="5">{news?'ПОХОДНАЯ ГАЗЕТА   /   1 ФЕВРАЛЯ 1959':cuts?'ЭКСПЕРТИЗА ПАЛАТКИ':lab?'РАДИОЛОГИЧЕСКАЯ ЭКСПЕРТИЗА':'МАТЕРИАЛЫ ДЕЛА'}</text>
 <text x="138" y="377" fontFamily="Georgia" fontWeight="bold" fontSize="98">{news?'Вечерний Отортен':cuts?'Три разреза':lab?'Что показала проверка':'Причины гибели'}</text>
 {cuts?<g>
 <path d="M170 817L335 476H1560L1750 817Z" fill="#bbc4c2" stroke={ink} strokeWidth="5"/>
 {[0,1,2].map(i=><path key={i} d={`M${490+i*300} 552l${110+i*20} 162`} pathLength="1" strokeDasharray="1" strokeDashoffset={1-show(t,20+i*29)} stroke={red} strokeWidth="13"/>)}
 <text x="145" y="898" fontSize="33">Условное расположение   •   направление изнутри</text></g>:
 (news?(f>=F[122]?['Шутки участников похода','Снежный человек','Версия из юмористической газеты'] :['Шуточные новости и открытия','Сборка походной печки','Чуть больше 1 ч 02 мин 27 с']):lab?['Одежда — загрязнение на отдельных участках','Биологические образцы — в пределах нормы','Связь с гибелью не установлена']:causes?['6 человек — переохлаждение','3 человека — тяжёлые травмы','']:[]).map((line,i)=><g key={line} opacity={show(t,news&&f<F[61]?[8,121,350][i]:lab?[3,106,291][i]:10+i*49)}>
 <rect x="145" y={465+i*126} width={track(t,[10+i*49,50+i*49],[0,14])} height="75" fill={red}/>
 <text x="197" y={520+i*126} fontSize="53">{line}</text></g>)}
 <text x="146" y="1005" fontSize="29" letterSpacing="5">ГРАФИЧЕСКАЯ РЕКОНСТРУКЦИЯ</text>
 </>}
 </svg>;
}