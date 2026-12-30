import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';

const condensed = '"Arial Narrow", "Segoe UI", sans-serif';
const cream = '#eee7d9';

function envelope(frame: number, duration: number, edge: number) {
  return track(frame, [0, edge, duration - edge - 1, duration - 1], [0, 1, 1, 0]);
}

export function ChapterTitle({title, duration}: {title: string; duration: number}) {
  const opacity = envelope(useCurrentFrame(), duration, 12);
  return <AbsoluteFill style={{
    alignItems:'center', opacity, color:cream, paddingTop:449,
    background:'radial-gradient(ellipse 52% 47% at center, #080f11dc 0%, #0c111385 55%, transparent)',
    fontFamily:condensed, fontWeight:700, fontSize:90, lineHeight:'102px',
  }}>
    {title}
    <div style={{marginTop:28, width:Math.min(360, 248 + title.length * 9), height:3, background:'#cabda6'}} />
  </AbsoluteFill>;
}

type FactInfo = {
  title:string;
  context?:string;
  detail?:string;
  bars?:[string,number,number][];
  limit?:number;
};

// Sources and historical editions: Production 004 - Editorial V2.md, sections 4 and 10.
export const facts:Record<string,FactInfo> = {
  yardAge:{title:'Лето 1993',detail:'17 лет'},
  arrested:{title:'Сентябрь 1996',detail:'20 лет'},
  executionCode:{title:'Август 1997'},
  day365:{title:'День 365',detail:'с момента задержания'},
  visit:{title:'Весна 1998'},
  spring99:{title:'Май 1999'},
  released:{title:'Сентябрь 1999',detail:'23 года'},
  groupCrime:{context:'Россия, 1996',title:'26 433 преступления',detail:'Столько зарегистрированных преступлений совершили организованные группы.'},
  prisoner1995:{context:'Россия, 1995',title:'920 685 человек',detail:'В местах заключения, включая тех, кто находился под стражей до суда.'},
  remandCase:{context:'Тюрьмы и СИЗО, 1 июля 1997',title:'150% вместимости',
    limit:300000,bars:[['182 358 мест',0,182358],['273 367 человек',0,273367]]},
  criminalCode:{context:'1 января 1997',title:'Новый УК РФ',detail:'Срок за грабёж по предварительному сговору группы лиц',
    limit:10,bars:[['До изменения закона      4–10 лет',4,10],['После изменения      3–7 лет',3,7]]},
  sentence:{context:'Июль 1997     /     Грабёж',title:'3 года',detail:'Пункт «а» ч. 2 ст. 161 УК РФ\nИсправительная колония общего режима'},
  denomination:{context:'1 января 1998     /     Деноминация',title:'1 000 старых ₽ → 1 новый ₽',detail:'10 000 рублей стали 10 рублями. У цен и доходов убрали по три нуля, сохранив их соотношение.'},
  default98:{context:'17 августа 1998',title:'Финансовый кризис',detail:'Государство объявило о реструктуризации части долга и изменении валютной политики. Рубль резко обесценился.'},
  prisoner1998:{context:'Россия     /     Места заключения',title:'1 009 863 человека',detail:'Включая тех, кто находился под стражей до суда',
    limit:1100000,bars:[['1995      920 685',0,920685],['1998      1 009 863',0,1009863]]},
  isolation:{context:'Штрафной изолятор',title:'10 суток',detail:'За нарушение порядка отбывания наказания в ШИЗО могли поместить на срок до 15 суток.'},
  strict:{context:'Та же колония общего режима',title:'Строгие условия',detail:'Запираемое помещение. Возврат в обычные условия возможен не ранее чем через полгода без взысканий.'},
};

export function FactCard({fact,duration,right=false}:{fact:FactInfo;duration:number;right?:boolean}) {
  const opacity=envelope(useCurrentFrame(),duration,9);
  const position={position:'absolute' as const,opacity,color:cream,fontFamily:'"Segoe UI", sans-serif',[right?'right':'left']:98};
  if(!fact.context) return <div style={{...position,bottom:140,borderLeft:'5px solid #bc7964',padding:'8px 26px',
    textShadow:'0 2px 6px #000,0 1px 14px #000',background:'linear-gradient(90deg,#101614be,transparent)',minWidth:470}}>
    <div style={{fontFamily:condensed,fontSize:61,fontWeight:700}}>{fact.title}</div>
    {fact.detail && <div style={{fontSize:34}}>{fact.detail}</div>}
  </div>;
  return <div style={{...position,bottom:108,width:868,boxSizing:'border-box',background:'#222827f5',
    padding:'38px 42px 44px',borderLeft:'7px solid #9b544b',lineHeight:1.18}}>
    <div style={{fontSize:34,color:'#d4c7b4'}}>{fact.context}</div>
    <div style={{fontFamily:condensed,fontWeight:700,fontSize:fact.title.length>21?65:78,margin:'12px 0 20px'}}>{fact.title}</div>
    {fact.detail && <div style={{fontSize:35,whiteSpace:'pre-line',lineHeight:1.27}}>{fact.detail}</div>}
    {fact.bars?.map(([label,from,to],i)=><div key={label} style={{marginTop:18,fontSize:30,fontVariantNumeric:'tabular-nums'}}>
      {label}
      <div style={{marginTop:7,height:16,background:'#48504e'}}>
        <div style={{height:'100%',marginLeft:100*from/fact.limit!+'%',width:100*(to-from)/fact.limit!+'%',background:i?'#d18b77':'#d7cdb8'}}/>
      </div>
    </div>)}
    {fact.limit===10 && <div style={{display:'flex',justifyContent:'space-between',fontSize:28,marginTop:8}}>
      {[0,2,4,6,8,10].map(n=><span key={n}>{n}</span>)}
    </div>}
  </div>;
}
