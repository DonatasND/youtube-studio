import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {track} from '../../../../../Engine/Components/Motion';

export type FactInfo = {
  title: string;
  detail?: string;
  source?: string;
};

const font = '"Segoe UI", Arial, sans-serif';

function envelope(frame: number, duration: number, fade: number) {
  const edge = Math.min(fade, Math.floor(duration / 3));
  return track(frame, [0, edge, duration - edge - 1, duration - 1], [0, 1, 1, 0]);
}

export function ChapterTitle({title, duration}: {title: string; duration: number}) {
  const opacity = envelope(useCurrentFrame(), duration, 20);
  return (
    <AbsoluteFill style={{
      justifyContent: 'center', alignItems: 'center',
      backgroundColor: `rgba(7, 9, 12, ${0.83 * opacity})`,
      color: '#fff', fontFamily: font, pointerEvents: 'none',
    }}>
      <div style={{opacity, fontSize: 64, fontWeight: 500, textAlign: 'center'}}>
        {title}
        <div style={{width: '88%', height: 2, margin: '19px auto 0', backgroundColor: '#fff'}} />
      </div>
    </AbsoluteFill>
  );
}

export function FactCard({fact, duration}: {fact: FactInfo; duration: number}) {
  const opacity = envelope(useCurrentFrame(), duration, 12);
  return (
    <div style={{
      position: 'absolute', left: 102, bottom: 94, maxWidth: 1300,
      padding: '25px 38px 28px 30px', opacity,
      color: '#f8f6f0', fontFamily: font,
      background: 'linear-gradient(100deg, #12171bef 0%, #12171bd8 85%, #12171bc0 100%)',
      borderLeft: '3px solid #c1b196', pointerEvents: 'none',
    }}>
      <div style={{fontWeight: 600, fontSize: 51, lineHeight: 1.17}}>{fact.title}</div>
      {fact.detail && <div style={{fontSize: 35, lineHeight: 1.25, marginTop: 12}}>{fact.detail}</div>}
      {fact.source && <div style={{fontSize: 25, lineHeight: 1.25, marginTop: 14, color: '#e1d7c6'}}>{fact.source}</div>}
    </div>
  );
}

export const fictionNotice = 'Художественная история. Персонажи и события вымышлены';

export const facts = {
  yardAge: {title: '1993 • 17 лет'},
  crimeGroups: {
    title: '1993 — 5 691   ·   1995 — 8 223',
    detail: 'Организованные преступные формирования',
    source: 'Криминологический сборник, 1998, с. 88',
  },
  groupCrime: {
    title: '1996 — 26 433 преступления',
    detail: 'Совершённые организованными группами',
    source: 'Криминологический сборник, 1998, табл. 3',
  },
  arrested: {title: 'Сентябрь 1996 • 20 лет'},
  prisoner1995: {
    title: '1995 • 920 685 человек',
    detail: 'В местах заключения России, включая предварительное заключение',
    source: 'World Prison Brief',
  },
  remandCase: {
    title: 'Москва, 1996 • 90 человек / 30 мест',
    detail: 'Пример одного СИЗО',
    source: 'Human Rights Watch',
  },
  criminalCode: {
    title: '01.01.1997 • Вступление в силу УК РФ',
    detail: 'Прежняя ч. 2 ст. 145: 4–10 лет. Новая ч. 2 ст. 161: 3–7 лет.',
    source: 'УК РСФСР, Федеральный закон № 64-ФЗ, УК РФ',
  },
  sentence: {
    title: 'Июль 1997 • ч. 2 ст. 161 УК РФ',
    detail: '3 года • ИК общего режима',
    source: 'Художественная реконструкция',
  },
  executionCode: {
    title: '01.07.1997 • Вступление в силу УИК РФ',
    source: 'Федеральный закон № 2-ФЗ',
  },
  day365: {title: 'День 365 • со дня задержания'},
  denomination: {title: '1998 • Деноминация 1000 : 1', source: 'Банк России'},
  default98: {title: '17.08.1998 • Финансовый кризис', source: 'Банк России'},
  prisoner1998: {
    title: '1998 • 1 009 863 человека',
    detail: 'В местах заключения, включая предварительное заключение',
    source: 'World Prison Brief',
  },
  spring99: {title: 'Весна 1999'},
  released: {title: 'Сентябрь 1999 • 23 года'},
} satisfies Record<string, FactInfo>;
